
"use client";
import type { SyllabusUnit, SyllabusTopic } from "@/lib/syllabus";
import { stripSyllabusHours } from "@/lib/syllabus";

export function SyllabusOutline({ units }: {units: SyllabusUnit[]}) {
  return <div className="space-y-5">{(["THEORY", "PRACTICAL"] as const).map(section => {
    const sectionUnits = units.filter(u => (u.section || "THEORY") === section);
    if (!sectionUnits.length) return null;
    return <section key={section} className="space-y-2">
      <h3 className="text-base font-semibold">{section === "THEORY" ? "Theory" : "Practical"}</h3>
      {sectionUnits.map((unit, i) => <details key={unit.id} className="rounded-md border border-gray-200 dark:border-gray-700">
        <summary className="cursor-pointer px-3 py-2 text-sm font-medium">{section === "THEORY" ? `Unit ${i+1}: ` : ""}{unit.label}</summary>
        <div className="px-4 pb-3 space-y-3">
          {[{id:"",label:""}, ...(unit.subunits || [])].map(group => {
            const topics = unit.topics.filter(t => (t.subunitId || "") === group.id);
            if (!topics.length && !group.id) return null;
            return <div key={group.id}>{group.label && <h4 className="text-sm font-semibold mb-1">{group.label}</h4>}
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600 dark:text-gray-400">{topics.map(t => <li key={t.id}>{t.label}</li>)}</ul>
            </div>;
          })}
        </div>
      </details>)}
    </section>;
  })}</div>;
}

export function SyllabusUnitEditor({unit, onChange}: {unit:SyllabusUnit; onChange:(unit:SyllabusUnit)=>void}) {
  const changeTopic = (id:string, patch:Partial<SyllabusTopic>) => onChange({...unit, topics:unit.topics.map(t => t.id === id ? {...t,...patch} : t)});
  const groups = [{id:"",label:"Direct topics"}, ...(unit.subunits || [])];
  return <div className="space-y-3">
    <div className="flex gap-2">
      <label className="text-sm">Section<select aria-label="Syllabus section" className="block rounded border p-2 bg-background" value={unit.section || "THEORY"} onChange={e=>onChange({...unit,section:e.target.value as "THEORY"|"PRACTICAL"})}><option value="THEORY">Theory</option><option value="PRACTICAL">Practical</option></select></label>
      <label className="text-sm flex-1">Unit / practical area title<input className="block w-full rounded border p-2 bg-background" value={unit.label} onChange={e=>onChange({...unit,label:e.target.value})} onBlur={()=>onChange({...unit,label:stripSyllabusHours(unit.label)})}/></label>
    </div>
    {groups.map(group=><div key={group.id} className="border-l-2 pl-3 space-y-2">
      {group.id ? <div className="flex gap-2"><input aria-label="Subunit title" className="flex-1 rounded border p-2 bg-background" value={group.label} onChange={e=>onChange({...unit,subunits:unit.subunits?.map(s=>s.id===group.id?{...s,label:e.target.value}:s)})}/>
        <button type="button" className="text-xs text-red-600" onClick={()=>onChange({...unit,subunits:unit.subunits?.filter(s=>s.id!==group.id),topics:unit.topics.map(t=>t.subunitId===group.id?{...t,subunitId:undefined}:t)})}>Remove subunit (keep topics)</button></div> : <p className="text-xs font-medium">Direct topics</p>}
      {unit.topics.filter(t=>(t.subunitId||"")===group.id).map(topic=><div key={topic.id} className="flex flex-wrap gap-2">
        <input aria-label="Topic or activity" className="min-w-0 flex-1 rounded border p-2 text-sm bg-background" value={topic.label} onChange={e=>changeTopic(topic.id,{label:e.target.value})}/>
        <select aria-label="Move topic to subunit" className="max-w-40 rounded border p-1 text-xs bg-background" value={topic.subunitId||""} onChange={e=>changeTopic(topic.id,{subunitId:e.target.value||undefined})}>{groups.map(g=><option key={g.id} value={g.id}>{g.label||"Untitled subunit"}</option>)}</select>
        <button type="button" className="text-xs text-red-600" onClick={()=>onChange({...unit,topics:unit.topics.filter(t=>t.id!==topic.id)})}>Remove topic</button>
      </div>)}
      <button type="button" className="text-sm text-blue-600" onClick={()=>onChange({...unit,topics:[...unit.topics,{id:crypto.randomUUID(),label:"",...(group.id?{subunitId:group.id}:{})}]})}>+ Add {unit.section==="PRACTICAL"?"activity":"topic"}</button>
    </div>)}
    <button type="button" className="text-sm text-blue-600" onClick={()=>onChange({...unit,subunits:[...(unit.subunits||[]),{id:crypto.randomUUID(),label:""}]})}>+ Add subunit</button>
  </div>;
}
