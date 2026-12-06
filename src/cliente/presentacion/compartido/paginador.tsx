'use client';
export function Paginador({recurso}:{recurso:{hayAnterior:boolean;haySiguiente:boolean;cargando:boolean;anterior:()=>void;siguiente:()=>void}}){
 return <nav className="acciones margen-seccion" aria-label="Páginas de resultados"><button className="boton secundario" disabled={recurso.cargando||!recurso.hayAnterior} onClick={recurso.anterior}>Página anterior</button><button className="boton secundario" disabled={recurso.cargando||!recurso.haySiguiente} onClick={recurso.siguiente}>Página siguiente</button><p className="nota">Hasta 25 resultados por página. Los indicadores describen esta página.</p></nav>;
}
