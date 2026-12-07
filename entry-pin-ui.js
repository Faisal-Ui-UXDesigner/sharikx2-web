/** One password field with four decorative cells, matching Android SetupPinInput. */
export function bindEntryPins(root){
 root.querySelectorAll('[data-entry-pin]').forEach(wrapper=>{
  const input=wrapper.querySelector('input'),cells=[...wrapper.querySelectorAll('.entry-pin-cells i')];
  const draw=()=>{
   const position=Math.min(3,Math.max(0,input.selectionStart??input.value.length));
   cells.forEach((cell,index)=>{cell.classList.toggle('filled',index<input.value.length);cell.classList.toggle('focused',input===input.ownerDocument.activeElement&&position===index);});
   wrapper.classList.toggle('invalid',input.getAttribute('aria-invalid')==='true');
  };
  input.addEventListener('input',()=>{
   const value=input.value.replace(/[٠-٩]/g,digit=>String(digit.charCodeAt(0)-1632)).replace(/[۰-۹]/g,digit=>String(digit.charCodeAt(0)-1776));
   if(value!==input.value)input.value=value;
   input.removeAttribute('aria-invalid');draw();
  });
  for(const name of ['focus','blur','select','click','keyup'])input.addEventListener(name,draw);
  draw();
 });
}
