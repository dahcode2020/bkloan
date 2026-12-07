const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),cp=require('node:child_process');
// Run from repository root with the local application listening on port 3000.
// Uses only loopback HTTP and mocked providers; writes ignored .cache evidence.
(async()=>{
 fs.mkdirSync('.cache/security-audit',{recursive:true});
 const results={scope:{baseCommit:cp.execSync('git rev-parse HEAD',{encoding:'utf8'}).trim(),runtime:process.version,remoteTests:false},headers:[],probes:{}};
 for(const path of ['/','/demande','/mentions-legales','/espace-client','/admin/connexion','/espace-client/compte','/api/notifications/dispatch']){
  const response=await fetch('http://127.0.0.1:3000'+path,{method:path==='/api/notifications/dispatch'?'POST':'GET',redirect:'manual'});
  const selected={};for(const name of ['content-type','cache-control','content-security-policy','x-frame-options','x-content-type-options','referrer-policy','permissions-policy','strict-transport-security','x-powered-by','location'])selected[name]=response.headers.get(name);
  results.headers.push({path,status:response.status,headers:selected});await response.body?.cancel();
 }
 const calls={identity:0,assurance:0,updatePassword:0,signOut:0};
 const client={auth:{mfa:{getAuthenticatorAssuranceLevel:async()=>{calls.assurance++;return{data:{currentLevel:'aal1',nextLevel:'aal2'},error:null}}},updateUser:async()=>{calls.updatePassword++;return{error:null}},signOut:async()=>{calls.signOut++;return{error:null}}}};
 const source=ts.transpileModule(fs.readFileSync('lib/admin/actions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const module={exports:{}};const sandbox={exports:module.exports,module,require:name=>{
  if(name==='next/headers')return{cookies:async()=>({getAll:()=>[]})};
  if(name==='next/navigation')return{redirect:path=>{throw Object.assign(new Error('test redirect'),{redirect:path})}};
  if(name==='./auth')return{requireAdmin:async()=>{calls.identity++;return{id:'audit-only',email:'audit@example.test'}},createAdminAuthClient:async()=>client};
  if(name==='./auth-config')return{};if(name==='./security')return{};throw new Error('Unexpected import '+name);
 }};vm.runInNewContext(source,sandbox);const form=new FormData();form.set('password','audit-password-placeholder');form.set('confirmation','audit-password-placeholder');let redirect=null;try{await module.exports.updateAdminPassword({},form)}catch(error){if(!error.redirect)throw error;redirect=error.redirect;}
 results.probes.adminPassword={calls,redirect,interpretation:'Mocked provider only: no application AAL check before updateUser; no claim about hosted provider enforcement.'};
 const docSource=ts.transpileModule(fs.readFileSync('lib/communications/documents.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const dm={exports:{}};vm.runInNewContext(docSource,{exports:dm.exports,module:dm,TextDecoder});
 const objects=['<< /Type /Catalog /Pages 2 0 R /Open#41ction 4 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>','<< /S /Java#53cript /J#53 (app.alert\\(1\\)) >>'];let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((body,index)=>{offsets.push(Buffer.byteLength(pdf));pdf+=`${index+1} 0 obj\n${body}\nendobj\n`});const xref=Buffer.byteLength(pdf);pdf+=`xref\n0 5\n0000000000 65535 f \n`+offsets.slice(1).map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 results.probes.pdfFilter={encodedNames:dm.exports.validateDocument('audit.pdf','application/pdf',new Uint8Array(Buffer.from(pdf))),literalNames:dm.exports.validateDocument('audit.pdf','application/pdf',new Uint8Array(Buffer.from(pdf.replace('/Open#41ction','/OpenAction').replace('/Java#53cript','/JavaScript').replace('/J#53','/JS')))),interpretation:'Validation only; file never uploaded, opened, executed or emailed. External scanner not tested.'};
 // Report filenames/counts only, never candidate secret values.
 const files=cp.execSync('git ls-files -z',{encoding:'utf8'}).split('\0').filter(Boolean),patterns={privateKey:/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,githubToken:/\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,secretSupabase:/\bsb_secret_[A-Za-z0-9_-]{15,}/g,resendKey:/\bre_[A-Za-z0-9_-]{20,}/g};const matches=[];
 for(const path of files){if(!/\.(?:tsx?|m?js|cjs|json|md|sql|ya?ml|example)$/.test(path))continue;const text=fs.readFileSync(path,'utf8');for(const[kind,regex]of Object.entries(patterns)){const found=[...text.matchAll(regex)];if(found.length)matches.push({path,kind,count:found.length,allClearlyPlaceholder:found.every(m=>/fixture|example|replace|your|test|x{5}/i.test(m[0]))})}}
 results.secretPatternReview={trackedFilesOnly:true,valuesRedacted:true,matches,notes:'Heuristic, not full historical or deployed-secret scan. Empty patterns do not prove no secrets.'};
 fs.writeFileSync('.cache/security-audit/probes.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));
})().catch(error=>{console.error(error);process.exit(1)});
