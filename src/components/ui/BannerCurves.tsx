/** The orange and green curves behind a light green banner (PDF 01, 07). The banner is `relative overflow-hidden`. */
export function BannerCurves() {
  return (
    <>
      <span
        aria-hidden="true"
        className="absolute -bottom-[120px] -left-[47px] h-[239px] w-[347px] rounded-[50%] border-t-18 border-orange/60"
      />
      <span
        aria-hidden="true"
        className="absolute -top-[113px] -right-[75px] size-[415px] rounded-pill border-24 border-lime/50"
      />
    </>
  );
}
