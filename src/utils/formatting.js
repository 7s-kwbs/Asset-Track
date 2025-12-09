// src/utils/formatting.js
export const formatAssetCode = (assetCode) => {
  if (!assetCode) return 'N/A';
  
  const parts = assetCode.split('-');
  if (parts.length === 2) {
    const number = parseInt(parts[1], 10);
    if (!isNaN(number)) {
      return `${parts[0]}-${number.toString().padStart(3, '0')}`;
    }
  }
  return assetCode;
};