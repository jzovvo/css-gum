import './globals.css'

export const metadata = { title: 'css-gum + Next.js + Tailwind' }

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="bg-stone-900 text-white">{children}</body>
    </html>
  )
}
