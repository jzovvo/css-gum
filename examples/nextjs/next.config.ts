import { join } from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // css-gum is linked from the repository root, which Turbopack has to be able to read
  turbopack: { root: join(process.cwd(), '../..') },
}

export default nextConfig
