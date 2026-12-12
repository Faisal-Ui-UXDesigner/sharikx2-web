export function latinDigits(value){
 return String(value??'').replace(/[٠-٩۰-۹]/g,digit=>String(digit.charCodeAt(0)-(digit<='٩'?1632:1776)));
}

export function decimalInputText(value){
 return latinDigits(value).trim().replace('٫','.');
}
