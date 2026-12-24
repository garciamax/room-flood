// Phones and tablets get touch controls and a lighter picture. The water itself is the same.
// Add ?lite=1 or ?lite=0 to the address to force either picture.
const q = new URLSearchParams(location.search).get('lite');
export const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
export const LITE = q === null ? TOUCH : q !== '0';
