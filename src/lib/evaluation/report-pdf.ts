import {jsPDF} from 'jspdf';
import type {SubjectResult} from '../../../backend/evaluation/scoring';
export function reportPdf(title:string,period:string,date:string,result:SubjectResult,history:string){
 const doc=new jsPDF(); let y=0;
 function header(){doc.setFontSize(17);doc.text('NODEV52 | Informe de evaluación',18,21);doc.setFontSize(10);doc.text('Informe privado de apoyo extracurricular. Sin validez oficial.',18,29);y=42;}
 function write(text:string){for(const line of doc.splitTextToSize(text,172) as string[]){if(y>275){doc.addPage();header();}doc.text(line,18,y);y+=5;}y+=2;}
 header();write(title);write(`${period} · ${date} · Rúbrica ${result.rubricVersion}`);write(result.grade==null?'Evidencia insuficiente: sin nota concluyente.':`Nota: ${result.grade} / 10`);
 for(const c of result.competencies){write(`${c.competency}: ${c.score ?? 'sin evidencia suficiente'} · ${c.evidenceIds.length} evidencias${c.consolidated?' · consolidado':''}${c.needsRecovery?' · repasar':''}`);}
 const r=result.review;write(r?`Corrección: ${r.mode==='repeat'?'dos lecturas del mismo destino':'dos destinos de modelo configurados distintos'}. Acuerdo: ${Math.round(r.agreement*100)}%.`:'Corrección: modalidad no registrada.');write(`Evolución disponible: ${history}`);return doc;
}
