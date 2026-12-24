import type { SpaceFlag } from './types'

const safeStringify = (value: unknown): string => {
  return typeof value === 'symbol' ? value.toString() : String(value)
}

type Parser<T> = (value: unknown) => T | undefined

const parseNumber: Parser<number> = (value) => {
  try {
    const coerced = Number(value)
    return Number.isFinite(coerced) ? coerced : undefined
  } catch {
    return undefined
  }
}

const parseSpaceFlag: Parser<SpaceFlag> = (value) => {
  const coerced = parseNumber(value)
  return coerced === 0 || coerced === 1 ? coerced : undefined
}

type ValidationConfig<T> = {
  parse: Parser<T>
  paramName: string
  expectedType: string
}

const createValidator = <T extends readonly ValidationConfig<unknown>[]>(...configs: T) => {
  return (caller: string, ...values: unknown[]) => {
    const results = configs.map((config, index) => ({
      data: config.parse(values[index]),
      config,
      value: values[index],
    }))

    const allSuccess = results.every((r) => r.data !== undefined)

    if (allSuccess) {
      return {
        data: results.map((r) => r.data) as {
          [K in keyof T]: T[K] extends ValidationConfig<infer U> ? U : never
        },
        error: null,
      }
    }

    const errorMessages = results
      .filter((r) => r.data === undefined)
      .map(
        (r) =>
          `${r.config.paramName} expected ${r.config.expectedType}, received ${safeStringify(r.value)} (type: ${typeof r.value})`,
      )

    return {
      data: null,
      error: [caller, ...errorMessages].join('\n'),
    }
  }
}

const createSingleValidator = <T>(config: ValidationConfig<T>) => {
  return (caller: string, value: unknown) => {
    const data = config.parse(value)

    if (data !== undefined) {
      return {
        data,
        error: null,
      }
    }

    return {
      data: null,
      error: [
        caller,
        `${config.paramName} expected ${config.expectedType}, received ${safeStringify(value)} (type: ${typeof value})`,
      ].join('\n'),
    }
  }
}

export const checkViewportParams = createValidator(
  { parse: parseNumber, paramName: 'pixel', expectedType: 'number' },
  { parse: parseNumber, paramName: 'designDraft', expectedType: 'number' },
)

export const checkPercentParams = createValidator(
  { parse: parseNumber, paramName: 'child', expectedType: 'number' },
  { parse: parseNumber, paramName: 'parent', expectedType: 'number' },
)

export const checkDesignDraftScalingParams = createValidator(
  { parse: parseNumber, paramName: 'pixel', expectedType: 'number' },
  { parse: parseNumber, paramName: 'designDraft', expectedType: 'number' },
  { parse: parseNumber, paramName: 'percent', expectedType: 'number' },
)

export const checkSpaceFlag = createSingleValidator({
  parse: parseSpaceFlag,
  paramName: 'space',
  expectedType: '1 | 0',
})
