
const conexion = require('../config/conexion');


// Obtener todos los recintos registrados

const obtenerRecintos = async () => {
    const [resultado] = await conexion.query(`
        SELECT
            R.IDRecinto,
            R.NombreRecinto,
            R.CapacidadTotal,
            R.Estado,
            COALESCE(SUM(AC.CapacidadAsignada), 0) AS CapacidadAsignada,
            COUNT(AC.IDAsignacion) AS CantidadZonas
        FROM recinto R
        LEFT JOIN asignacioncapacidad AC
            ON R.IDRecinto = AC.IDRecinto
        GROUP BY
            R.IDRecinto,
            R.NombreRecinto,
            R.CapacidadTotal,
            R.Estado
        ORDER BY R.IDRecinto DESC
    `);

    return resultado;
};




// obtener los recintos con su informacion de direccion
const obtenerRecintosConDireccion = async () => {//hacer vista
    const [resultado] = await conexion.query(`
        SELECT
            R.IDRecinto,
            R.IDDireccion,
            R.NombreRecinto,
            R.CapacidadTotal,
            R.Estado,
            D.Colonia,
            D.Calle,
            D.Referencia,
            D.RutaImagen,
            M.IDMunicipio,
            M.Nombre AS Municipio,
            DP.IDDpto,
            DP.NombreDpt AS Departamento
        FROM recinto R
        INNER JOIN direccion D
            ON R.IDDireccion = D.IDDireccion
        INNER JOIN municipio M
            ON D.IDMunicipio = M.IDMunicipio
        INNER JOIN departamentos DP
            ON M.IDDpto = DP.IDDpto
        ORDER BY R.IDRecinto DESC
    `);
    return resultado;
};
const obtenerDepartamentos = async () => {
    const [resultado] = await conexion.query(`
        SELECT IDDpto, NombreDpt
        FROM departamentos
        ORDER BY NombreDpt
    `);
    return resultado;
};
const obtenerMunicipios = async (idDpto) => {
    const [resultado] = await conexion.query(`
        SELECT IDMunicipio, Nombre
        FROM municipio
        WHERE IDDpto = ?
        ORDER BY Nombre
    `, [idDpto]);
    return resultado;
};
const crearRecinto = async (datos) => {
    const conexionBD = await conexion.getConnection();
    try {
        await conexionBD.beginTransaction();
        const [direccion] = await conexionBD.query(`
            INSERT INTO direccion (
                Colonia,
                Calle,
                Referencia,
                RutaImagen,
                IDMunicipio
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            datos.Colonia,
            datos.Calle,
            datos.Referencia,
            datos.RutaImagen || null,
            datos.IDMunicipio
        ]);
        const idDireccion = direccion.insertId;
        const [recinto] = await conexionBD.query(`
            INSERT INTO recinto (
                IDDireccion,
                NombreRecinto,
                CapacidadTotal,
                Estado
            )
            VALUES (?, ?, ?, ?)
        `, [
            idDireccion,
            datos.NombreRecinto,
            datos.CapacidadTotal,
            datos.Estado
        ]);
        await conexionBD.commit();
        return {
            IDRecinto: recinto.insertId,
            IDDireccion: idDireccion
        };
    } catch (error) {
        await conexionBD.rollback();
        throw error;
    } finally {
        conexionBD.release();
    }
};


// Actualizar un recinto y su dirección
const actualizarRecinto = async (idRecinto, datos) => {
    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        // Obtener la dirección asociada al recinto
        const [recintos] = await conexionBD.query(`
            SELECT IDDireccion
            FROM recinto
            WHERE IDRecinto = ?
        `, [idRecinto]);

        if (recintos.length === 0) {
            throw new Error('El recinto no existe.');
        }

        const idDireccion = recintos[0].IDDireccion;

        // Actualizar la dirección
        await conexionBD.query(`
            UPDATE direccion
            SET
                Colonia = ?,
                Calle = ?,
                Referencia = ?,
                RutaImagen = COALESCE(?, RutaImagen),
                IDMunicipio = ?
            WHERE IDDireccion = ?
        `, [
            datos.Colonia,
            datos.Calle,
            datos.Referencia,
            datos.RutaImagen || null,
            datos.IDMunicipio,
            idDireccion
        ]);

        // Actualizar los datos del recinto
        await conexionBD.query(`
            UPDATE recinto
            SET
                NombreRecinto = ?,
                CapacidadTotal = ?,
                Estado = ?
            WHERE IDRecinto = ?
        `, [
            datos.NombreRecinto,
            datos.CapacidadTotal,
            datos.Estado,
            idRecinto
        ]);

        await conexionBD.commit();

        return {
            IDRecinto: Number(idRecinto),
            IDDireccion: idDireccion
        };

    } catch (error) {
        await conexionBD.rollback();
        throw error;

    } finally {
        conexionBD.release();
    }
};


const obtenerZonasDisponibles = async () => {
    const [resultado] = await conexion.query(`
        SELECT
            IDZonasRecinto,
            NombreZona,
            Detalles,
            RutaImagen
        FROM zonasrecinto
        WHERE Estado = 1
        ORDER BY NombreZona
    `);

    return resultado;
};

const obtenerZonasRecinto = async (idRecinto) => {
    const [resultado] = await conexion.query(`
        SELECT
            AC.IDAsignacion,
            AC.IDRecinto,
            AC.IDZonasRecinto,
            AC.CapacidadAsignada,
            ZR.NombreZona,
            ZR.Detalles,
            EXISTS (
                SELECT 1
                FROM Evento E
                INNER JOIN EventoxZonaPrecio EZP
                    ON EZP.IDEvento = E.IDEvento
                WHERE E.IDRecinto = AC.IDRecinto
                  AND EZP.IDZonasRecinto = AC.IDZonasRecinto
            ) AS TieneEventos
        FROM asignacioncapacidad AC
        INNER JOIN zonasrecinto ZR
            ON AC.IDZonasRecinto = ZR.IDZonasRecinto
        WHERE AC.IDRecinto = ?
        ORDER BY ZR.NombreZona
    `, [idRecinto]);

    return resultado;
};



const asignarZonaRecinto = async (idRecinto, idZona, capacidadAsignada) => {
    if (
        !Number.isInteger(Number(idRecinto)) ||
        Number(idRecinto) <= 0 ||
        !Number.isInteger(Number(idZona)) ||
        Number(idZona) <= 0 ||
        !Number.isInteger(Number(capacidadAsignada)) ||
        Number(capacidadAsignada) < 0
    ) {
        const error = new Error('Los datos de la asignación no son válidos.');
        error.statusCode = 400;
        throw error;
    }

    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        const [recintos] = await conexionBD.query(`
            SELECT CapacidadTotal
            FROM recinto
            WHERE IDRecinto = ?
            FOR UPDATE
        `, [idRecinto]);

        if (recintos.length === 0) {
            const error = new Error('El recinto no existe.');
            error.statusCode = 404;
            throw error;
        }

        const [zonas] = await conexionBD.query(`
            SELECT IDZonasRecinto
            FROM zonasrecinto
            WHERE IDZonasRecinto = ? AND Estado = 1
        `, [idZona]);

        if (zonas.length === 0) {
            const error = new Error('La zona no existe o está inactiva.');
            error.statusCode = 400;
            throw error;
        }

        const [asignaciones] = await conexionBD.query(`
            SELECT
                COALESCE(SUM(CapacidadAsignada), 0) AS CapacidadUtilizada,
                COUNT(*) AS Cantidad
            FROM asignacioncapacidad
            WHERE IDRecinto = ?
        `, [idRecinto]);

        if (Number(asignaciones[0].Cantidad) > 0) {
            const [duplicada] = await conexionBD.query(`
                SELECT IDAsignacion
                FROM asignacioncapacidad
                WHERE IDRecinto = ? AND IDZonasRecinto = ?
            `, [idRecinto, idZona]);

            if (duplicada.length > 0) {
                const error = new Error('Esta zona ya está asignada al recinto.');
                error.statusCode = 409;
                throw error;
            }
        }

        const capacidadDisponible =
            Number(recintos[0].CapacidadTotal) -
            Number(asignaciones[0].CapacidadUtilizada);

        if (capacidadAsignada > capacidadDisponible) {
            throw new Error(
                `La capacidad disponible es de ${capacidadDisponible} personas.`
            );
        }

        const [resultado] = await conexionBD.query(`
            INSERT INTO asignacioncapacidad (
                CapacidadAsignada,
                IDRecinto,
                IDZonasRecinto
            )
            VALUES (?, ?, ?)
        `, [capacidadAsignada, idRecinto, idZona]);

        await conexionBD.commit();

        return {
            IDAsignacion: resultado.insertId,
            IDRecinto: idRecinto,
            IDZonasRecinto: idZona,
            CapacidadAsignada: capacidadAsignada
        };

    } catch (error) {
        await conexionBD.rollback();
        throw error;
    } finally {
        conexionBD.release();
    }
};

const eliminarZonaRecinto = async (idRecinto, idZona) => {
    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        const [asignaciones] = await conexionBD.query(`
            SELECT IDAsignacion
            FROM AsignacionCapacidad
            WHERE IDRecinto = ? AND IDZonasRecinto = ?
            FOR UPDATE
        `, [idRecinto, idZona]);

        if (asignaciones.length === 0) {
            const error = new Error('La zona no está asignada a este recinto.');
            error.statusCode = 404;
            throw error;
        }

        const [eventos] = await conexionBD.query(`
            SELECT E.Titulo
            FROM Evento E
            INNER JOIN EventoxZonaPrecio EZP
                ON EZP.IDEvento = E.IDEvento
            WHERE E.IDRecinto = ?
              AND EZP.IDZonasRecinto = ?
            LIMIT 1
        `, [idRecinto, idZona]);

        if (eventos.length > 0) {
            const error = new Error(
                `No se puede quitar la zona porque está configurada en el evento "${eventos[0].Titulo}".`
            );
            error.statusCode = 409;
            throw error;
        }

        await conexionBD.query(`
            DELETE FROM AsignacionCapacidad
            WHERE IDRecinto = ? AND IDZonasRecinto = ?
        `, [idRecinto, idZona]);

        await conexionBD.commit();
    } catch (error) {
        await conexionBD.rollback();
        throw error;
    } finally {
        conexionBD.release();
    }
};

const actualizarCapacidadesZonasRecinto = async (idRecinto, asignaciones) => {
    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        const [recintos] = await conexionBD.query(`
            SELECT CapacidadTotal
            FROM recinto
            WHERE IDRecinto = ?
            FOR UPDATE
        `, [idRecinto]);

        if (recintos.length === 0) {
            throw new Error('El recinto no existe.');
        }

        const capacidadTotal = Number(recintos[0].CapacidadTotal);

        const capacidadUtilizada = asignaciones.reduce(
            (total, zona) => total + Number(zona.CapacidadAsignada),
            0
        );

        if (capacidadUtilizada > capacidadTotal) {
            throw new Error('La capacidad asignada supera la capacidad total del recinto.');
        }

        for (const zona of asignaciones) {
            const capacidad = Number(zona.CapacidadAsignada);
            const idAsignacion = Number(zona.IDAsignacion);

            if (
                !Number.isInteger(capacidad) ||
                capacidad <= 0 ||
                !Number.isInteger(idAsignacion) ||
                idAsignacion <= 0
            ) {
                throw new Error('Los datos de las capacidades no son válidos.');
            }

            const [resultado] = await conexionBD.query(`
                UPDATE asignacioncapacidad
                SET CapacidadAsignada = ?
                WHERE IDAsignacion = ? AND IDRecinto = ?
            `, [capacidad, idAsignacion, idRecinto]);

            if (resultado.affectedRows === 0) {
                throw new Error('No se encontró una asignación del recinto.');
            }
        }

        await conexionBD.commit();

        return true;

    } catch (error) {
        await conexionBD.rollback();
        throw error;
    } finally {
        conexionBD.release();
    }
};

module.exports = {
    obtenerRecintos,
    obtenerRecintosConDireccion,
    obtenerDepartamentos,
    obtenerMunicipios,
    crearRecinto,
    actualizarRecinto,
    obtenerZonasDisponibles,
obtenerZonasRecinto,
    asignarZonaRecinto,
    eliminarZonaRecinto,
    actualizarCapacidadesZonasRecinto
};
