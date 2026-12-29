// Review a new record against the manufacturer's source before adding it here.
// The sample values are editable amounts in CAD, not retailer quotes.
export const settings = {
  reviewed: "2026-12-18",
  first: "sun-660",
  second: "mini-12",
  missed: 1,
};

export const sources = {
  film: {"label":"Film guide","url":"https://support.polaroid.com/hc/en-us/articles/115012394347-What-film-do-I-use-with-Polaroid-cameras"},
  format: {"label":"Image sizes","url":"https://support.polaroid.com/hc/en-us/articles/115012363647-What-are-Polaroid-photo-dimensions"},
  pack: {"label":"Pack capacity","url":"https://support.polaroid.com/hc/en-us/articles/115012554988-Why-are-there-only-8-photos-in-a-Polaroid-film-pack"},
  series: {"label":"600 series","url":"https://support.polaroid.com/hc/en-us/articles/115012463128-Polaroid-600-series-cameras"},
  sx: {"label":"SX-70 series","url":"https://support.polaroid.com/hc/en-us/articles/115012463268-Polaroid-SX-70-series-cameras"},
  box: {"label":"OneStep & Pronto manual","url":"https://support.polaroid.com/hc/article_attachments/360003484127#page=1"},
  power: {"label":"SX-70 pack","url":"https://shop-us.polaroid.com/products/bw-sx70-instant-film"},
  i2: {"label":"I-2 film setting","url":"https://support.polaroid.com/hc/en-us/articles/13538194970258-What-Polaroid-films-are-compatible-with-the-I-2-Instant-Camera"},
  i2usb: {"label":"I-2 specifications","url":"https://www.polaroid.com/en_us/products/polaroid-i2-travel-set"},
  go: {"label":"Go specifications","url":"https://www.polaroid.com/en_us/products/go-polaroid-camera-generation-2"},
  now: {"label":"Now specifications","url":"https://www.polaroid.com/en_us/products/polaroid-now"},
  now2: {"label":"Now specifications","url":"https://www.polaroid.com/en_ca/products/polaroid-now-generation-2"},
  plus: {"label":"Now+ specifications","url":"https://www.polaroid.com/en_ca/products/now-plus-polaroid-camera/black"},
  gen3: {"label":"Gen 3 charging","url":"https://press.polaroid.com/246847-introducing-polaroid-now-now-generation-3/"},
  one: {"label":"OneStep 2 film","url":"https://support.polaroid.com/hc/en-us/articles/115013216267-What-film-do-I-use-with-the-Polaroid-OneStep-2"},
  one2: {"label":"Charging guide","url":"https://support.polaroid.com/hc/en-us/articles/115013193927-OneStep-2-battery-life-and-charging-guide"},
  mini8: {"label":"Mini 8 manual","url":"https://www.instax.com/support/pdf/instaxmini8_manual_01.pdf#page=2"},
  mini9: {"label":"Mini 9 manual","url":"https://asset.fujifilm.com/www/ca/files/2020-12/d3bc5c07a401367503a20710e43c82f9/instax_mini9_manual.pdf#page=1"},
  mini11: {"label":"Mini 11 manual","url":"https://www.instax.com/support/pdf/instaxmini11_manual_01.pdf#page=16"},
  mini12: {"label":"Mini 12 specifications","url":"https://www.instax.com/mini_12/en/spec/"},
  mini13: {"label":"Mini 13 specifications","url":"https://www.instax.com/mini13/en/spec/"},
  mini40: {"label":"Mini 40 manual","url":"https://www.instax.com/mini40/assets/pdf/manuals/manual_ww.pdf#page=16"},
  mini41: {"label":"Mini 41 specifications","url":"https://www.instax.com/mini41/en/spec/"},
  mini70: {"label":"Mini 70 manual","url":"https://asset.fujifilm.com/www/us/files/2020-05/5492d496098c823e4f195a5e772ee741/instax_mini70_manual_01.pdf#page=18"},
  m90: {"label":"Mini 90 manual","url":"https://www.instax.com/support/pdf/instaxmini90_manual_01.pdf#page=1"},
  mini90: {"label":"Mini 90 specifications","url":"https://www.fujifilm.com/ca/en/consumer/instax/cameras/mini90/specifications"},
  mini99: {"label":"Mini 99 specifications","url":"https://www.instax.com/mini99/en/spec/"},
  sq1: {"label":"SQ1 manual","url":"https://www.instax.com/sq1/assets/manuals/manual_us.pdf#page=17"},
  sq6: {"label":"SQ6 manual","url":"https://asset.fujifilm.com/www/kr/files/2021-04/7e3ceee69a0372f5458692868c4bda27/instax_square_sq6_manual_01.pdf#page=16"},
  sq40: {"label":"SQ40 specifications","url":"https://www.instax.com/sq40/en/spec/"},
  wide300: {"label":"WIDE 300 specifications","url":"https://www.fujifilm.com/us/en/consumer/instax/cameras/wide300/specifications"},
  wide400: {"label":"WIDE 400 specifications","url":"https://www.instax.com/wide400/en/spec/"},
  instaxsq: {"label":"SQUARE film","url":"https://www.fujifilm.com/ca/en/consumer/instax/film"},
  instaxwide: {"label":"WIDE film","url":"https://www.fujifilm.com/ca/en/consumer/instax/cameras/wide300/film"},
  spectra: {"label":"Unsupported formats","url":"https://support.polaroid.com/hc/en-us/articles/115012563988-Unsupported-Polaroid-cameras-and-film-formats"},
};

// Image area, in millimetres, rounded to the nearest mm. The longer
// dimension is horizontal on WIDE film and vertical on portrait formats.
export const films = {
  p600: {name: "Polaroid 600", size: [77, 79], shots: 8, price: 24, refs: ["film", "format", "pack"]},
  sx70: {name: "Polaroid SX-70", size: [77, 79], shots: 8, price: 24, refs: ["film", "format", "pack", "power"]},
  itype: {name: "Polaroid i-Type", size: [77, 79], shots: 8, price: 20, refs: ["film", "format", "pack"]},
  go: {name: "Polaroid Go", size: [46, 47], shots: 8, price: 14, refs: ["film", "format", "pack"]},
  mini: {name: "instax mini", size: [46, 62], shots: 10, price: 12, refs: ["mini12"]},
  square: {name: "instax SQUARE", size: [62, 62], shots: 10, price: 16, refs: ["instaxsq"]},
  wide: {name: "instax WIDE", size: [99, 62], shots: 10, price: 18, refs: ["instaxwide"]},
};

const classic = {
  brand: "Polaroid", power: "Battery inside the film pack", compatible: ["p600"], refs: ["series"],
  tip: "An i-Type pack lacks the battery this camera needs. A vintage counter can show 10 even when a new pack holds eight.",
};
const sx = {
  ...classic, compatible: ["sx70"], refs: ["sx", "film"],
  tip: "Check for a conversion first. Using faster 600 film in an original SX-70 needs a suitable neutral density filter. This guide lists direct fits.",
};
const hardbody = {
  ...sx, refs: ["box", "film"],
  tip: "Check for an SX-70 label inside the empty film door. Similar names appear on later cameras that use different film.",
};
const modern = {
  brand: "Polaroid", power: "Rechargeable · USB-C", compatible: ["itype", "p600"],
  tip: "Choose i-Type or 600. Even with a 600 pack inserted, charge the camera’s own battery before going out.",
};
const fuji = {
  brand: "Fujifilm", power: "2 × AA alkaline (LR6)", compatible: ["mini"],
  tip: "Match the word mini on the box. Replace both batteries together. Check the film window before opening the back.",
};
const square = {
  ...fuji, compatible: ["square"], power: "2 × CR2 lithium",
  tip: "Look for SQUARE on the pack. Instax mini and WIDE cartridges will not fit this camera.",
};
const wide = {
  ...fuji, compatible: ["wide"], power: "4 × AA alkaline (LR6)",
  tip: "Check for the WIDE label on the cartridge. Allow room in your bag for a full set of four batteries.",
};

export const cameras = [
  { ...classic, id: "sun-660", name: "Sun 660", aliases: ["Sun 660 Autofocus", "Sun 660 AF"] },
  { ...classic, id: "slr-680", name: "SLR 680", aliases: ["680 SLR"], tip: "Despite its folding body, the SLR 680 takes 600 film. A pack of SX-70 film will give the wrong exposure." },
  { ...classic, id: "impulse", name: "Impulse" },
  { ...classic, id: "impulse-af", name: "Impulse AF", aliases: ["Impulse Autofocus"] },
  { ...classic, id: "close-up-636", name: "636 Close-up", aliases: ["Close Up 636"] },
  { ...classic, id: "lightmixer-630", name: "630 Lightmixer", aliases: ["LM630", "Lightmixer 630"] },
  { ...classic, id: "supercolor-635", name: "Supercolor 635", aliases: ["635 Supercolor"] },
  { ...classic, id: "spirit-600", name: "Spirit 600" },
  { ...sx, id: "sx-70", name: "SX-70", aliases: ["SX-70 Land Camera", "SX-70 original"] },
  { ...sx, id: "sx-70-sonar", name: "SX-70 Sonar", aliases: ["Sonar OneStep SX-70", "SX-70 Sonar OneStep"] },
  { ...hardbody, id: "one-step", name: "OneStep (original SX-70)" },
  { ...hardbody, id: "button", name: "The Button" },
  { ...hardbody, id: "pronto", name: "Pronto!" },
  { ...hardbody, id: "pronto-rf", name: "Pronto! RF" },
  { ...hardbody, id: "pronto-sonar", name: "Pronto! Sonar", aliases: ["Pronto! Autofocus"] },
  { ...modern, id: "one-step-2", name: "OneStep 2", power: "Rechargeable · Micro-USB", refs: ["one", "one2"] },
  { ...modern, id: "now-2", name: "Now Generation 2", aliases: ["Now 2", "Now Gen 2"], refs: ["now2"] },
  { ...modern, id: "now-3", name: "Now Generation 3", aliases: ["Now 3", "Now Gen 3"], refs: ["now", "gen3"] },
  { ...modern, id: "now-plus-3", name: "Now+ Generation 3", aliases: ["Now+ 3", "Now Plus Gen 3"], refs: ["plus", "gen3"] },
  { ...modern, id: "go-2", name: "Go Generation 2", aliases: ["Go Gen 2", "Go 2"], compatible: ["go"], refs: ["go"],
    tip: "A double box has two separate eight-shot packs. Use half of the double box price for a single cartridge." },
  { ...modern, id: "i-2", name: "I-2", compatible: ["itype", "p600", "sx70"], refs: ["i2", "i2usb"],
    tip: "Select the film type on the camera when loading a new pack. Follow the I-2 instructions below for the mode button and dial." },
  { ...fuji, id: "mini-8", name: "instax mini 8", refs: ["mini8"] },
  { ...fuji, id: "mini-9", name: "instax mini 9", refs: ["mini9"] },
  { ...fuji, id: "mini-11", name: "instax mini 11", refs: ["mini11"] },
  { ...fuji, id: "mini-12", name: "instax mini 12", refs: ["mini12"] },
  { ...fuji, id: "mini-13", name: "instax mini 13", refs: ["mini13"], power: "2 × AA alkaline (LR6) or NiMH (HR6)",
    tip: "Use two cells of the same type. Fujifilm also allows a matched pair of HR6 nickel metal hydride cells for this model." },
  { ...fuji, id: "mini-40", name: "instax mini 40", refs: ["mini40"] },
  { ...fuji, id: "mini-41", name: "instax mini 41", refs: ["mini41"] },
  { ...fuji, id: "mini-70", name: "instax mini 70", refs: ["mini70"], power: "2 × CR2 lithium",
    tip: "The mini 70 takes CR2 cells. Check the battery compartment before buying a spare set." },
  { ...fuji, id: "mini-90", name: "instax mini 90", aliases: ["Neo Classic", "mini 90 Neo Classic"], refs: ["mini90", "m90"], power: "1 × NP-45A rechargeable",
    tip: "Look for both the rechargeable battery and a compatible charger in the listing. Check the label against the power specification." },
  { ...fuji, id: "mini-99", name: "instax mini 99", refs: ["mini99"], power: "1 × NP-70S rechargeable",
    tip: "The mini 99 uses a different battery from the mini 90. Check for NP-70S on the battery label." },
  { ...square, id: "sq-1", name: "instax SQUARE SQ1", refs: ["sq1"] },
  { ...square, id: "sq-6", name: "instax SQUARE SQ6", refs: ["sq6"] },
  { ...square, id: "sq-40", name: "instax SQUARE SQ40", refs: ["sq40"] },
  { ...wide, id: "wide-300", name: "instax WIDE 300", refs: ["wide300"] },
  { ...wide, id: "wide-400", name: "instax WIDE 400", refs: ["wide400"] },
];

// One example of a vintage body with an original ten-shot counter.
export const trip = {
  camera: "sun-660",
  dial: 10,
  film: "p600",
  options: ["itype", "p600", "sx70"],
  notes: {
    itype: "An i-Type pack has no battery. The Sun 660 needs the battery in its 600 pack to power the shutter and motor.",
    p600: "The 600 pack supplies both the battery and the correct film speed. An i-Type pack has no battery.",
    sx70: "SX-70 packs have a battery but use slower film. The Sun 660 is calibrated for the faster 600 film."
  },
  stops: [
    ["coast", "Orca coast"], ["peaks", "Rockies"],
    ["prairie", "Prairies"], ["loon", "Lake loon"],
    ["city", "Toronto"], ["stairs", "Montréal"],
    ["shore", "Red shore"], ["light", "Atlantic"]
  ],
};
