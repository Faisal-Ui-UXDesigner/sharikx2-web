export function inventoryProductForm({editing=false,ownerCatalog=false}={}){
 const category='<button type="button" data-choose-category class="inventory-choice-trigger" aria-haspopup="dialog">اختر التصنيف</button><input name="category" type="hidden"><input name="customCategory" hidden maxlength="100" placeholder="اكتب التصنيف">';
 const decimal=ownerCatalog?'inputmode="decimal" dir="ltr"':'type="number" step="0.01"';
 return `<h2>${editing?'تعديل بيانات الصنف':'إضافة صنف'}</h2><form><fieldset>
  <label>رقم الباركود<div class="input-pair"><input name="barcode" maxlength="100" inputmode="numeric"><button type="button" data-camera-scan class="outline">مسح</button></div></label>
  <label>اسم الصنف<input name="name" required maxlength="150"></label>
  <label>الوحدة<button type="button" data-choose-unit class="inventory-choice-trigger" aria-haspopup="dialog">قطعة</button><input name="unitChoice" type="hidden"><input name="unit" required maxlength="40" placeholder="اكتب الوحدة"></label>
  <input name="piecesPerUnit" type="hidden">
  <label>التصنيف${ownerCatalog?' (اختياري)':''}${category}</label>
  <label>سعر البيع المتوقع للوحدة<input name="salePrice" ${decimal} min="0.01" required></label>
  <label>حد تنبيه المخزون (اختياري)<input name="lowStock" ${decimal} min="0" placeholder="مثلاً 5"></label>
  <p class="muted small">تنبيه صباحي مرة واحدة عند بلوغ الحد؛ اتركه فارغاً لإيقاف التنبيه.</p>
  <label>ملاحظات (اختياري)<textarea name="notes" maxlength="500"></textarea></label>
  ${editing?'':'<p class="muted small">تُضاف الكمية وتكلفة الشراء عند اعتماد فاتورة شراء.</p>'}
  </fieldset><p role="alert"></p><div class="inventory-editor-actions"><button type="submit" class="primary">${ownerCatalog?(editing?'حفظ التعديلات':'إضافة الصنف'):'✓ اعتماد'}</button><button type="button" data-close class="outline">إلغاء</button></div></form>`;
}
