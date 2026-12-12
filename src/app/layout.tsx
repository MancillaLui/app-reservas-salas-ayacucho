import type { Metadata } from 'next';
import '../cliente/estilos/tema.css';
import '../cliente/estilos/interfaz.css';
import '../cliente/estilos/estudio.css';
import '../cliente/estilos/paneles.css';
import {SesionProvider} from '../cliente/presentacion/compartido/sesion';
export const metadata:Metadata={title:'EnsayaYa | Salas de ensayo en Ayacucho',description:'Reserva tu sala por horas o solicita instrumentos para llevar fuera del local en Ayacucho.'};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="es" data-scroll-behavior="smooth"><body><SesionProvider>{children}</SesionProvider></body></html>; }
