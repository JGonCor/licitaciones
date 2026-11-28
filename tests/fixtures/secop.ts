// Filas reales del dataset SECOP II p6dx-8zbt (consultadas el 28/11/2026), recortadas a los campos que usamos.
import type { FilaSecop } from "../../supabase/functions/_shared/secop.ts";

/** Régimen especial: el título es el contratista y no trae fecha de recepción de ofertas. */
export const FDN_ADM_4402737_26: FilaSecop = {
  entidad: "FINANCIERA DE DESARROLLO NACIONAL S.A.",
  nit_entidad: "860509022",
  departamento_entidad: "No Definido",
  ciudad_entidad: "No Definido",
  id_del_proceso: "CO1.REQ.11396333",
  referencia_del_proceso: "FDN-ADM-4402737-26",
  nombre_del_procedimiento: "ACTIVA MARKETING COMMUNICATIONS SAS",
  descripci_n_del_procedimiento: "No definido",
  fase: "Presentación de oferta",
  fecha_de_publicacion_del: "2026-11-20T09:10:59.943",
  id_contrato: "No definido",
  precio_base: "103963422",
  modalidad_de_contratacion: "Contratación régimen especial",
  estado_del_procedimiento: "Publicado",
  adjudicado: "No",
  nombre_del_proveedor: "No Definido",
  estado_de_apertura_del_proceso: "Abierto",
  tipo_de_contrato: "Prestación de servicios",
  urlproceso: { url: "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11254967" },
  estado_resumen: "Presentación de oferta",
};

/** Mínima cuantía de Sibaté: sigue en fase "Presentación de oferta" pero cerró el 25/11/2026 9:00 a. m. */
export const SIBATE_MIC_SP_005_2026: FilaSecop = {
  entidad: "MUNICIPIO DE SIBATE",
  nit_entidad: "899999372",
  departamento_entidad: "Cundinamarca",
  ciudad_entidad: "Sibaté",
  id_del_proceso: "CO1.REQ.11397783",
  referencia_del_proceso: "MIC-SP-005-2026",
  nombre_del_procedimiento: "MINIMA CUANTIA",
  descripci_n_del_procedimiento: "PRESTACIÓN DE SERVICIOS LOGÍSTICOS INTEGRALES PARA LA PROMOCIÓN DE ESPACIOS DE PARTICIPACIÓN CIUDADANA ACTIVA, ACCESO A LA INFORMACIÓN PÚBLICA Y EJERCICIOS DE TRANSPARENCIA, EN EL MARCO DE LA RENDICIÓN DE CUENTAS DEL PLAN DE DESARROLLO MUNICIPAL  SIBATÉ NOS INSPIRA 2024-2028",
  fase: "Presentación de oferta",
  fecha_de_publicacion_del: "2026-11-19T21:22:57.397",
  id_contrato: "No definido",
  precio_base: "49025340",
  modalidad_de_contratacion: "Mínima cuantía",
  fecha_de_recepcion_de: "2026-11-25T09:00:00.000",
  estado_del_procedimiento: "Abierto",
  adjudicado: "No",
  nombre_del_proveedor: "No Definido",
  estado_de_apertura_del_proceso: "Cerrado",
  tipo_de_contrato: "Prestación de servicios",
  urlproceso: { url: "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11253954" },
  estado_resumen: "Presentación de oferta",
};

/** Mínima cuantía de MinTIC (Fondo Único de TIC): cierra el 27/11/2026 10:00 a. m. */
export const MINTIC_FTIC_MIC_015_2026: FilaSecop = {
  entidad: "FONDO UNICO DE TECNOLOGÍAS DE LA INFORMACIÓN Y LAS COMUNICACIONES",
  nit_entidad: "8001316486",
  departamento_entidad: "Distrito Capital de Bogotá",
  ciudad_entidad: "Bogotá",
  id_del_proceso: "CO1.REQ.11403771",
  referencia_del_proceso: "FTIC-MIC-015-2026",
  nombre_del_procedimiento: "PROCESO CARACTERIZACIÓN",
  descripci_n_del_procedimiento: "4430023 - PRESTAR LOS SERVICIOS PARA LA IDENTIFICACIÓN Y ACTUALIZACIÓN DE LOS GRUPOS DE VALOR INTERNOS Y EXTERNOS DEL MINISTERIO DE TECNOLOGÍAS DE LA INFORMACIÓN Y LAS COMUNICACIONES - MINTIC, EN EL MARCO DE LA ESTRATEGIA DE RESPONSABILIDAD SOCIAL INSTITUCIONAL.",
  fase: "Presentación de oferta",
  fecha_de_publicacion_del: "2026-11-20T20:02:07.292",
  id_contrato: "No definido",
  precio_base: "140000000",
  modalidad_de_contratacion: "Mínima cuantía",
  fecha_de_recepcion_de: "2026-11-27T10:00:00.000",
  estado_del_procedimiento: "Publicado",
  adjudicado: "No",
  nombre_del_proveedor: "No Definido",
  estado_de_apertura_del_proceso: "Abierto",
  tipo_de_contrato: "Prestación de servicios",
  urlproceso: { url: "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11260226" },
  estado_resumen: "Presentación de oferta",
};

/** Fecha simulada de las pruebas: 26/11/2026 12:00 m. hora Bogotá. */
export const AHORA = new Date("2026-11-26T12:00:00-05:00");
