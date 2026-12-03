export async function mockLegacyAccountingMode(page) {
 await page.evaluate(async () => {
  const {Api}=await import('/api.js');
  const rpc=Api.prototype.rpc;
  Api.prototype.rpc=function(name,params,...options) {
   if(name==='sharikx2_project_accounting_mode_v1') {
    return Promise.resolve({project_id:params.p_project,accounting_version:1,enabled:false});
   }
   return rpc.call(this,name,params,...options);
  };
 });
}
