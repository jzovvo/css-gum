export type Pixel = number

export type DesignDraft = number

export type Percent = number

export type SpaceFlag = 0 | 1

export type Order = 'asc' | 'desc'

export type VSCodeLanguageIdentifier =
  | 'abap'
  | 'bat'
  | 'bibtex'
  | 'clojure'
  | 'coffeescript'
  | 'c'
  | 'cpp'
  | 'csharp'
  | 'dockercompose'
  | 'css'
  | 'cuda-cpp'
  | 'd'
  | 'dart'
  | 'diff'
  | 'dockerfile'
  | 'erlang'
  | 'fsharp'
  | 'git-commit'
  | 'git-rebase'
  | 'go'
  | 'groovy'
  | 'handlebars'
  | 'haml'
  | 'haskell'
  | 'html'
  | 'ini'
  | 'java'
  | 'javascript'
  | 'javascriptreact'
  | 'json'
  | 'jsonc'
  | 'julia'
  | 'latex'
  | 'less'
  | 'lua'
  | 'makefile'
  | 'markdown'
  | 'objective-c'
  | 'objective-cpp'
  | 'ocaml'
  | 'pascal'
  | 'perl'
  | 'perl6'
  | 'php'
  | 'plaintext'
  | 'powershell'
  | 'jade, pug'
  | 'python'
  | 'r'
  | 'razor'
  | 'ruby'
  | 'rust'
  | 'scss'
  | 'sass'
  | 'shaderlab'
  | 'shellscript'
  | 'slim'
  | 'sql'
  | 'stylus'
  | 'svelte'
  | 'swift'
  | 'typescript'
  | 'typescriptreact'
  | 'tex'
  | 'vb'
  | 'vue'
  | 'vue-html'
  | 'xml'
  | 'xsl'
  | 'yaml'

export interface SnippetConfig {
  prefix: string
  body: string | string[]
  scope?: string
}

export type Snippets = Record<string, SnippetConfig>

export type ViewportWidthUnit = 'vw' | 'dvw' | 'lvw' | 'svw'
export type ViewportHeightUnit = 'vh' | 'dvh' | 'lvh' | 'svh'
