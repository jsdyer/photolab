// Nominal inches. Landscape/portrait and custom dimensions are handled separately.
export const sizes = [[4, 6], [5, 7], [8, 10], [8, 12], [4, 4], [5, 5], [8, 8]];
export const limits = {
  minInch: 3, maxInch: 12, maxTrim: 10, maxExtra: 5,
  maxBatch: 20, maxFileMB: 35, maxPhotoMP: 50, maxZipMB: 96,
  ppi: 300, quality: 0.96
};
export const exampleTrim = { top: 2, right: 3, bottom: 2, left: 1 };
export const defaultExtra = 1;
