export default function Home() {
  return (
    <main className="relative overflow-hidden">
      <div className="mx-auto w-[vwc(1440)] bg-stone-700 py-[vwc(40)] max-p1:w-[vwc(375)]">
        <h1 className="text-center text-[length:vwc(80)] max-p1:text-[length:vwc(32)]">
          Resize the window
        </h1>
      </div>
      <div className="h-[vw(120)] w-[vw(300)] bg-orange-500 text-[length:vw(32)] max-p1:w-[vw(160)] max-p1:text-[length:vw(16)]">
        w-[vw(300)], mobile 160
      </div>
      <div className="h-[vwc(120)] w-[vwc(300)] bg-sky-600 text-[length:vwc(32)] max-p1:w-[vwc(160)] max-p1:text-[length:vwc(16)]">
        w-[vwc(300)], mobile 160
      </div>
      <div className="relative h-[vwc(120)]">
        <div className="absolute top-0 left-[vwe(100)] bg-emerald-600 text-[length:vwc(32)] max-p1:left-[vwe(20)] max-p1:text-[length:vwc(16)]">
          left-[vwe(100)], mobile 20
        </div>
      </div>
    </main>
  )
}
