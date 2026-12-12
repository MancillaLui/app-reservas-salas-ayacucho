export function EstudioArte({nombre,tono=0}:{nombre:string;tono?:number}) {
  return <div className={`estudio-arte estudio-tono-${tono%2}`} role="img" aria-label={`Ilustración musical de ${nombre}`}><span className="arte-etiqueta">IMAGEN ILUSTRATIVA</span><span className="arte-numero" aria-hidden="true">{String(tono+1).padStart(2,'0')}</span></div>;
}
