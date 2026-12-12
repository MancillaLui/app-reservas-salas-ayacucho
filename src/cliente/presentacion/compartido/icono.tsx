const trazos = {
  inicio:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  agenda:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M7 14h2m4 0h2m-8 3h2',
  equipo:'M5 2h14v20H5z M9 6h6 M16 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  nota:'M9 17V5l11-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  reloj:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  pago:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M2 10h20M6 15h4',
  recibo:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h4',
  reporte:'M3 20h18M6 16v-5m6 5V4m6 12V8',
  ayuda:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2.2Q12 12 12 14m0 3h.01',
  sumar:'M12 4v16M4 12h16',
  listo:'m4 12 5 5L20 6',
  onda:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
  micro:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
  teclado:'M2 5h20v14H2zM7 5v8m5-8v8m5-8v8M9 14v5m6-5v5',
  bateria:'M3 8a9 4 0 1 0 18 0 9 4 0 1 0-18 0m0 0v9c2 5 16 5 18 0V8M7 12v7m10-7v7M10 8l9-6',
  flecha:'M5 19 19 5M6 5h13v13',
};
export type Simbolo=keyof typeof trazos;
export function Icono({tipo}:{tipo:Simbolo}){
  return <svg className="icono-estudio" width="21" height="21" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={trazos[tipo]}/></svg>;
}
export function Instrumento({nombre}:{nombre:string}){
  const tipo=/micr|voz|voces/i.test(nombre)?'micro':/bater|percusi|platillo/i.test(nombre)?'bateria':/tecla|piano/i.test(nombre)?'teclado':/ampli|parlante|audio|sonido/i.test(nombre)?'equipo':'nota';
  return <Icono tipo={tipo}/>;
}
