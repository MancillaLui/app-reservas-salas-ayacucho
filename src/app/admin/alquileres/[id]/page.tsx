import {DetalleAlquiler} from '../../../../cliente/presentacion/alquileres/alquileres';
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <DetalleAlquiler id={id} admin/>;}
