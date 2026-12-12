import Swagger from '../../cliente/presentacion/documentacion/swagger';
export const metadata={title:'EnsayaYa | Referencia de la API',robots:{index:false,follow:false}};
export default function Docs() { return <main className="documentacion-api"><div className="docs-cabecera"><a href="/">Volver a EnsayaYa</a><h1>EnsayaYa · Referencia de la API</h1><p>Las operaciones privadas requieren autenticación.</p></div><Swagger/></main>; }
