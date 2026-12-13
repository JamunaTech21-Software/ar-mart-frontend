import { Hind_Siliguri, Poppins } from "next/font/google";

/**
 * Poppins: headings and numbers (named in PDF page 34).
 * Hind Siliguri: body text. Not named in the PDF; matched from the design
 * (Bangla glyphs + its Latin "Hind" letterforms). It covers both English and
 * Bangla, so the later Bangla phase needs no font change.
 */
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const hindSiliguri = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const fontVariables = `${poppins.variable} ${hindSiliguri.variable}`;
