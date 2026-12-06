 
const eventosQueries = require('../queries/eventosQ');
 
const validarEvento = async (datos, fechaGuardada = null, idEventoExcluir = null) => {
    let {
        Titulo,
        Descripcion,
        RestriccionXEdad,
        Estado,
        Fecha,
        HoraInicio,
        HoraFin,
        HoraIngreso,
        IDRecinto,
        codVestimenta,
        PermiteAcompanante,
        MaxAcompanantes,
        TipoImporte = 'G15',
        Categorias
    } = datos;
 
    // Validar campos obligatorios
    if (
        typeof Titulo !== 'string' || !Titulo.trim() ||
        typeof Descripcion !== 'string' || !Descripcion.trim() ||
        !Fecha ||
        !HoraInicio ||
        !HoraFin ||
        !HoraIngreso ||
        !IDRecinto ||
        !RestriccionXEdad ||
        Estado === undefined || Estado === null || Estado === ''
    ) {
        return 'Todos los campos obligatorios deben estar completos.';
    }
 
    // Validar estado
    if (!['0', '1', 0, 1].includes(Estado)) {
        return 'El estado del evento no es válido.';
    }
 
    // Corregir el texto antiguo de los datos de prueba
    if (RestriccionXEdad === 'Mayores de 18') {
        RestriccionXEdad = 'Mayores de 18 años';
    }
 
    // Validar restricción de edad
    const edadesPermitidas = [
        'Todo público',
        'Mayores de 12 años',
        'Mayores de 18 años'
    ];
 
    if (!edadesPermitidas.includes(RestriccionXEdad)) {
        return 'La restricción de edad no es válida.';
    }
 
    // Validar formato y fecha
    if (!/^\d{4}-\d{2}-\d{2}$/.test(Fecha)) {
        return 'La fecha no tiene un formato válido.';
    }
 
    const [anio, mes, dia] = Fecha.split('-').map(Number);
    const fechaEvento = new Date(anio, mes - 1, dia);
    const fechaActual = new Date();
 
    fechaActual.setHours(0, 0, 0, 0);
 
    if (
        fechaEvento.getFullYear() !== anio ||
        fechaEvento.getMonth() !== mes - 1 ||
        fechaEvento.getDate() !== dia ||
        (fechaEvento < fechaActual && Fecha !== fechaGuardada)
    ) {
        return 'La fecha del evento no es válida o ya pasó.';
    }
 
    // Validar horarios
const formatoHora = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
 
const horaInicio = HoraInicio?.slice(0, 5);
const horaFin = HoraFin?.slice(0, 5);
const horaIngreso = HoraIngreso?.slice(0, 5);
 
if (
    !formatoHora.test(HoraInicio) ||
    !formatoHora.test(HoraFin) ||
    !formatoHora.test(HoraIngreso) ||
    horaFin <= horaInicio ||
    horaIngreso > horaInicio
) {
    return 'Los horarios no son válidos. La apertura debe ser antes o a la hora de inicio y la hora final posterior.';
}
 
    // Validar recinto
    const idRecinto = Number(IDRecinto);
 
    if (!Number.isInteger(idRecinto) || idRecinto <= 0) {
        return 'Debes seleccionar un recinto válido.';
    }
 
    const recintos = await eventosQueries.obtenerRecintos();
 
    if (!recintos.some(recinto => Number(recinto.IDRecinto) === idRecinto)) {
        return 'El recinto seleccionado no existe.';
    }
 
    const eventoEnHorario = await eventosQueries.obtenerEventoEnHorarioRecinto({
        Fecha,
        HoraIngreso: horaIngreso,
        HoraFin: horaFin,
        IDRecinto: idRecinto,
        IDEventoExcluir: idEventoExcluir
    });

    if (eventoEnHorario) {
        return 'El recinto ya tiene otro evento reservado en ese horario, considerando la apertura de puertas y una hora después de su finalización.';
    }

    // Validar categorías
    if (!Array.isArray(Categorias) || Categorias.length === 0) {
        return 'Debes seleccionar al menos una categoría.';
    }
 
    const categoriasNumericas = Categorias.map(Number);
 
    if (
        categoriasNumericas.some(id => !Number.isInteger(id) || id <= 0) ||
        new Set(categoriasNumericas).size !== categoriasNumericas.length
    ) {
        return 'Las categorías seleccionadas no son válidas.';
    }
 
    const categoriasDisponibles = await eventosQueries.obtenerCategorias();
 
    if (!categoriasNumericas.every(id =>
        categoriasDisponibles.some(
            categoria => Number(categoria.IDCategoriaEventos) === id
        )
    )) {
        return 'Una o más categorías no existen.';
    }
 
    // Validar acompañantes
    if (!['0', '1', 0, 1].includes(PermiteAcompanante)) {
        return 'La opción de acompañantes no es válida.';
    }
 
    if (!['G15', 'EXE'].includes(TipoImporte)) {
        return 'El tipo de importe no es válido.';
    }

    let cantidadAcompanantes = null;
 
    if (Number(PermiteAcompanante) === 1) {
        cantidadAcompanantes = Number(MaxAcompanantes);
 
        if (
            !Number.isInteger(cantidadAcompanantes) ||
            cantidadAcompanantes <= 0
        ) {
            return 'La cantidad de acompañantes debe ser mayor que cero.';
        }
    }
 
    return {
        valido: true,
        datos: {
            Titulo: Titulo.trim(),
            Descripcion: Descripcion.trim(),
            RestriccionXEdad,
            Estado: Number(Estado),
            Fecha,
            HoraInicio,
            HoraFin,
            HoraIngreso: horaIngreso,
            IDRecinto: idRecinto,
            codVestimenta: codVestimenta?.trim() || null,
            PermiteAcompanante: Number(PermiteAcompanante),
            MaxAcompanantes: cantidadAcompanantes,
            TipoImporte,
            Categorias: categoriasNumericas
        }
    };
};
 
module.exports = validarEvento;
 