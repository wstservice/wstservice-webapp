
import React, { useEffect, useState, useRef } from "react";

const STORAGE_KEY = "takel_onderhoud_wstservice_v2";
function uid(p="id"){return `${p}_${Math.random().toString(36).slice(2,9)}`;}
function load(){ try{ const r=localStorage.getItem(STORAGE_KEY); return r?JSON.parse(r):{customers:[]}; }catch(e){return {customers:[]};} }
function save(s){ localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }

export default function App(){
  const [state, setState] = useState(()=>load());
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedTakelId, setSelectedTakelId] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [takelName, setTakelName] = useState("");
  const [takelSerial, setTakelSerial] = useState("");
  const [takelCapacity, setTakelCapacity] = useState("");
  const [takelYear, setTakelYear] = useState("");
  const [takelLocation, setTakelLocation] = useState("");
  const printRef = useRef();

  useEffect(()=> save(state), [state]);

  const customers = state.customers || [];
  const customer = customers.find(c=>c.id===selectedCustomerId) || null;
  const takel = customer ? (customer.takels||[]).find(t=>t.id===selectedTakelId) : null;

  function addCustomer(){
    if(!customerName.trim()) return;
    const c={id:uid("cust"), name:customerName.trim(), takels:[]};
    const next = {...state, customers:[...customers, c]} ;
    setState(next); setCustomerName(""); setSelectedCustomerId(c.id);
  }
  function removeCustomer(id){ if(!confirm("Verwijder klant en alle takels/documenten?")) return; setState({...state, customers: customers.filter(c=>c.id!==id)}); setSelectedCustomerId(null); setSelectedTakelId(null); }

  function addTakel(){
    if(!customer) return alert("Selecteer eerst een klant");
    if(!takelName.trim()) return;
    const t={ id:uid("takel"), name:takelName.trim(), serial:takelSerial.trim(), capacity:takelCapacity.trim(), year:takelYear.trim(), location:takelLocation.trim(), documents:[], maintenance:[] };
    const next = {...state, customers: customers.map(c=> c.id===customer.id ? {...c, takels:[...c.takels, t]} : c) };
    setState(next); setTakelName(""); setTakelSerial(""); setTakelCapacity(""); setTakelYear(""); setTakelLocation(""); setSelectedTakelId(t.id);
  }
  function removeTakel(id){ if(!confirm("Verwijder takel en alle documenten?")) return; setState({...state, customers: customers.map(c=> c.id===customer.id ? {...c, takels: c.takels.filter(t=>t.id!==id)} : c)}); setSelectedTakelId(null); }

  // document upload (keeps old behavior)
  async function fileToDataUrl(file){ return await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
  async function uploadDocs(files){
    if(!takel) return;
    const docs=[];
    for(const f of Array.from(files)){
      const data = await fileToDataUrl(f);
      docs.push({id:uid("doc"), name:f.name, dataUrl:data, size:f.size, type:f.type, uploadedAt:new Date().toISOString()});
    }
    const next={...state, customers: customers.map(c=> c.id===customer.id ? {...c, takels: c.takels.map(t=> t.id===takel.id ? {...t, documents:[...t.documents, ...docs]} : t)} : c)};
    setState(next);
  }

  // Maintenance reports with photos
  async function addMaintenanceReport({date, technician, type, notes, photos}){
    if(!takel) return;
    const photoObjs = [];
    for(const p of photos || []){
      const data = await fileToDataUrl(p);
      photoObjs.push({id:uid("ph"), name: p.name, dataUrl: data, uploadedAt: new Date().toISOString()});
    }
    const report = { id: uid("rep"), date: date, technician: technician || "", type: type || "", notes: notes || "", photos: photoObjs };
    const next = {...state, customers: customers.map(c=> c.id===customer.id ? {...c, takels: c.takels.map(t=> t.id===takel.id ? {...t, maintenance: [...t.maintenance, report]} : t)} : c)};
    setState(next);
  }

  function exportTakelReportPDF(takelToExport){
    // Create a printable window with structured HTML and call print. This works offline and allows user to save as PDF.
    const w = window.open("","_blank","width=900,height=700");
    const html = renderReportHTML(customer, takelToExport);
    w.document.write(html);
    w.document.close();
    w.focus();
    // give browser a moment to load images (best-effort)
    setTimeout(()=> w.print(), 500);
  }

  function renderReportHTML(customer, takel){
    const logo = "/logo.jpg";
    const maintenanceHtml = (takel.maintenance||[]).map(m=>`
      <div style="border-top:1px solid #ddd;padding-top:8px;margin-top:8px;">
        <div><strong>Datum:</strong> ${m.date} &nbsp; <strong>Technieker:</strong> ${m.technician}</div>
        <div><strong>Type:</strong> ${m.type}</div>
        <div style="margin-top:6px;">${m.notes.replace(/\n/g,"<br/>")}</div>
        <div style="margin-top:6px;">${(m.photos||[]).map(p=>`<div style="margin-top:6px;"><img src="${p.dataUrl}" style="max-width:200px;max-height:150px;border:1px solid #ccc"/></div>`).join("")}</div>
      </div>
    `).join("");
    return `
      <html>
      <head><meta charset="utf-8"><title>Rapport - ${takel.name}</title></head>
      <body style="font-family:Arial,Helvetica,sans-serif;color:#222;padding:18px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
          <img src="${logo}" style="height:60px;object-fit:contain"/>
          <div><h2 style="margin:0">WST Service</h2><div style="color:#666">Takel Onderhoud - Rapport</div></div>
        </div>
        <h3>Klanten: ${customer.name}</h3>
        <h4>Takel: ${takel.name}</h4>
        <div><strong>Serienr:</strong> ${takel.serial || '-'} &nbsp; <strong>Capaciteit:</strong> ${takel.capacity || '-'} &nbsp; <strong>Bouwjaar:</strong> ${takel.year || '-'}</div>
        <div style="margin-top:12px;"><strong>Locatie:</strong> ${takel.location || '-'}</div>
        <hr/>
        <h4>Onderhoudshistoriek</h4>
        ${maintenanceHtml || "<div>Geen onderhoudsrapporten.</div>"}
      </body>
      </html>
    `;
  }

  // Helper: mark next inspection - simple example: next inspection 1 year after last maintenance by default (demo)
  function computeNextInspection(t){
    if(!t) return "";
    if((t.maintenance||[]).length===0) return "";
    const last = t.maintenance.slice().sort((a,b)=> a.date>b.date? -1:1)[0];
    try{ const d = new Date(last.date); d.setFullYear(d.getFullYear()+1); return d.toISOString().slice(0,10); }catch(e){ return ""; }
  }

  // UI rendering
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-gray-900 text-white p-4 shadow">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <img src="/logo.jpg" alt="WST Service" style={{height:48}}/>
          <div>
            <h1 className="text-2xl font-bold">WST Service</h1>
            <div className="text-sm text-gray-300">Takel Onderhoud — versie 2</div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-12 gap-6">
          <aside className="col-span-3 bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold">Klanten</h2>
            <div className="mt-3 space-y-2 max-h-72 overflow-auto">
              {customers.map(c=> (
                <button key={c.id} onClick={()=>{ setSelectedCustomerId(c.id); setSelectedTakelId(null); }} className={`w-full text-left p-2 rounded ${selectedCustomerId===c.id? "bg-orange-50 border-l-4 border-orange-500":"hover:bg-gray-50"}`}>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-gray-500">{c.takels.length} takel(s)</div>
                </button>
              ))}
            </div>
            <div className="mt-4">
              <input className="w-full p-2 border rounded" placeholder="Nieuwe klant naam" value={customerName} onChange={(e)=>setCustomerName(e.target.value)} />
              <div className="flex gap-2 mt-2">
                <button onClick={addCustomer} className="px-3 py-1 rounded bg-emerald-600 text-white">Voeg toe</button>
                {customer && <button onClick={()=>removeCustomer(customer.id)} className="px-3 py-1 rounded bg-red-500 text-white">Verwijder</button>}
              </div>
            </div>
          </aside>

          <main className="col-span-5 bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold">Takels</h2>
            {customer ? (
              <>
                <div className="text-sm text-gray-600 mb-3">Geselecteerde klant: <strong>{customer.name}</strong></div>
                <div className="space-y-2 max-h-64 overflow-auto">
                  {(customer.takels||[]).map(t=> (
                    <div key={t.id} className={`p-2 rounded border ${selectedTakelId===t.id? "bg-orange-50 border-orange-200":"bg-white"}`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">{t.name}</div>
                          <div className="text-xs text-gray-500">Serienr: {t.serial||'—'} — Cap: {t.capacity||'—'}</div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={()=> setSelectedTakelId(t.id)} className="px-2 py-1 rounded border">Open</button>
                          <button onClick={()=>{ setSelectedCustomerId(customer.id); removeTakel(t.id); }} className="px-2 py-1 rounded border text-red-600">Verwijder</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t pt-3">
                  <input className="w-full p-2 border rounded mb-2" placeholder="Takel naam" value={takelName} onChange={(e)=>setTakelName(e.target.value)} />
                  <input className="w-full p-2 border rounded mb-2" placeholder="Serienummer" value={takelSerial} onChange={(e)=>setTakelSerial(e.target.value)} />
                  <div className="grid grid-cols-3 gap-2">
                    <input className="p-2 border rounded" placeholder="Capaciteit (ton)" value={takelCapacity} onChange={(e)=>setTakelCapacity(e.target.value)} />
                    <input className="p-2 border rounded" placeholder="Bouwjaar" value={takelYear} onChange={(e)=>setTakelYear(e.target.value)} />
                    <input className="p-2 border rounded" placeholder="Locatie" value={takelLocation} onChange={(e)=>setTakelLocation(e.target.value)} />
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button onClick={addTakel} className="px-3 py-1 rounded bg-orange-600 text-white">Voeg takel toe</button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-gray-500">Selecteer een klant om takels te bekijken en toevoegen.</div>
            )}
          </main>

          <section className="col-span-4 bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold">Details</h2>
            {takel ? (
              <div>
                <div className="mb-3">
                  <div className="font-medium text-lg">{takel.name}</div>
                  <div className="text-xs text-gray-500">Serienr: {takel.serial||'—'} — Capaciteit: {takel.capacity||'—'}</div>
                  <div className="text-xs text-gray-500">Locatie: {takel.location||'—'}</div>
                  <div className="text-xs text-gray-500">Volgende keuring (voorstel): {computeNextInspection(takel)||'niet beschikbaar'}</div>
                </div>

                <div className="mb-4">
                  <h3 className="font-medium">Documenten</h3>
                  <div className="text-xs text-gray-500 mb-2">Upload tekeningen, handleidingen, attesten.</div>
                  <input type="file" multiple onChange={(e)=> uploadDocs(e.target.files)} />
                  <div className="mt-2 space-y-2 max-h-36 overflow-auto">
                    {(takel.documents||[]).map(d=> (
                      <div key={d.id} className="flex items-center justify-between border rounded p-2">
                        <div><div className="font-medium text-sm">{d.name}</div><div className="text-xs text-gray-500">{new Date(d.uploadedAt).toLocaleString()}</div></div>
                        <div className="flex gap-2">
                          <button onClick={()=> downloadDataUrl(d)} className="px-2 py-1 rounded border">Download</button>
                        </div>
                      </div>
                    ))}
                    {takel.documents.length===0 && <div className="text-xs text-gray-500">Nog geen documenten.</div>}
                  </div>
                </div>

                <div className="mb-4">
                  <h3 className="font-medium">Onderhoudsrapporten</h3>
                  <div className="text-xs text-gray-500 mb-2">Voeg meerdere rapporten per jaar toe — met foto&apos;s.</div>
                  <MaintenanceForm onSave={addMaintenanceReport} />
                  <div className="mt-2 space-y-2 max-h-48 overflow-auto">
                    {(takel.maintenance||[]).slice().sort((a,b)=> a.date>b.date?-1:1).map(m=> (
                      <div key={m.id} className="border rounded p-2">
                        <div className="flex justify-between">
                          <div><div className="text-sm font-medium">{m.date} — {m.type}</div><div className="text-xs text-gray-700">Technieker: {m.technician}</div></div>
                        </div>
                        <div className="text-xs mt-2">{m.notes}</div>
                        <div className="mt-2 flex gap-2 overflow-auto">
                          {(m.photos||[]).map(p=> <img key={p.id} src={p.dataUrl} style={{height:80,objectFit:'cover',border:'1px solid #ddd'}} alt={p.name} />)}
                        </div>
                      </div>
                    ))}
                    {takel.maintenance.length===0 && <div className="text-xs text-gray-500">Nog geen onderhoudsrapporten.</div>}
                  </div>
                </div>

                <div className="flex gap-2 mt-2">
                  <button onClick={()=> exportTakelReportPDF(takel)} className="px-3 py-1 rounded bg-sky-600 text-white">Exporteer rapport (print/PDF)</button>
                  <button onClick={()=> prepareForUpload(takel)} className="px-3 py-1 rounded bg-gray-200">Voorbereid voor online (TODO)</button>
                </div>

              </div>
            ) : (
              <div className="text-sm text-gray-500">Selecteer een takel om details, documenten en onderhoud te beheren.</div>
            )}
          </section>
        </div>

        <footer className="mt-6 text-xs text-gray-500">Demo v2 — foto&apos;s en rapporten opgeslagen lokaal as Data URLs. Voor productie: verbind met een backend en object storage.</footer>
      </div>
    </div>
  );
}

// Small helpers
function downloadDataUrl(d){
  const arr = d.dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length; const u8 = new Uint8Array(n);
  while(n--) u8[n] = bstr.charCodeAt(n);
  const blob = new Blob([u8], {type:mime}); const url = URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download=d.name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

// Maintenance form component (includes multiple photo upload)
function MaintenanceForm({onSave}){
  const [date,setDate]=useState(""); const [technician,setTechnician]=useState(""); const [type,setType]=useState("Keuring"); const [notes,setNotes]=useState(""); const [photos,setPhotos]=useState([]);

  function handleFiles(e){ setPhotos(Array.from(e.target.files || [])); }

  function save(){
    if(!date) return alert("Kies een datum");
    onSave({date, technician, type, notes, photos});
    setDate(""); setTechnician(""); setType("Keuring"); setNotes(""); setPhotos([]);
    // reset file input by clearing value (handled in DOM via key change)
    const fi=document.getElementById("maintenance-files"); if(fi) fi.value = "";
  }

  return (
    <div className="border rounded p-2 mb-2">
      <div className="grid grid-cols-2 gap-2">
        <input type="date" className="p-2 border rounded" value={date} onChange={(e)=>setDate(e.target.value)} />
        <input className="p-2 border rounded" placeholder="Technieker" value={technician} onChange={(e)=>setTechnician(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2">
        <select className="p-2 border rounded" value={type} onChange={(e)=>setType(e.target.value)}><option>Keuring</option><option>Herstelling</option><option>Periodiek</option></select>
        <input id="maintenance-files" type="file" multiple accept="image/*" className="p-2" onChange={handleFiles} />
      </div>
      <textarea className="w-full p-2 border rounded mt-2" rows={3} placeholder="Notities" value={notes} onChange={(e)=>setNotes(e.target.value)} />
      <div className="flex justify-end mt-2"><button onClick={save} className="px-3 py-1 rounded bg-emerald-600 text-white">Opslaan rapport</button></div>
    </div>
  );
}

// Placeholder: prepare data for future upload to backend
function prepareForUpload(takel){
  // This function demonstrates how you could prepare the takel object (including base64 images)
  // to be sent to a server API. For production you should NOT send huge base64 strings in JSON;
  // prefer multipart/form-data or upload images to object storage and send references.
  alert("Dit bereidt het takel-pakket voor voor upload (demo). In productie: stuur naar uw API.");
  // Example payload creation (not sent):
  // const payload = { takel, customerId: ... }
  // TODO: implement actual API call (fetch/axios) to upload payload to server.
}
