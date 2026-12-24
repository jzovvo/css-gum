const colors = {
  yellow: '\x1b[33m',
  reset: '\x1b[0m',
}

export const consoleWarn = (message: string) => {
  console.warn(`${colors.yellow}[css-gum warn]${colors.reset} ${message}`)
}
