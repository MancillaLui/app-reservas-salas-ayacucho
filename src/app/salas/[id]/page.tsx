import {DetalleSala} from '../../../cliente/presentacion/publico/detalle-sala';
export default async function Page({params}:{params:Promise<{id:string}>}) {const {id}=await params;return <DetalleSala id={id}/>;}
