const bcrypt = require('bcrypt');
const validarTelefono = require('../utils/validarTelefono');

const {
    obtenerUsuarioPorCorreo,
    insertarUsuario
} = require('../queries/usuariosQ');

const registrarUsuario = async (datos) => {
    // valida campos obligatorios
    if (
        !datos.primerNombre ||
        !datos.primerApellido ||
        !datos.telefono ||
        !datos.correo ||
        !datos.fechaNacimiento ||
        !datos.contrasena
    ) {
        return {
            exitoso: false,
            mensaje: 'Complete todos los campos obligatorios.'
        };
    }

    const telefonoValidado = validarTelefono(datos.telefono);

    if (!telefonoValidado) {
        return {
            exitoso: false,
            mensaje: 'Ingrese un número de teléfono válido.'
        };
    }

    if (!validarFechaNacimiento(datos.fechaNacimiento)) {
        return {
            exitoso: false,
            mensaje: 'La edad debe estar entre 16 y 109 años y la fecha de nacimiento debe ser válida.'
        }
    };

    // valida longitud de la contrasena
    if (datos.contrasena.length < 8) {
        return {
            exitoso: false,
            mensaje: 'La contraseña debe tener al menos 8 caracteres.'
        };
    }
    const usuarioExistente = await obtenerUsuarioPorCorreo(datos.correo);//valida que el correo no este registrado
    if (usuarioExistente) {
        return {
            exitoso: false,
            mensaje: 'Este correo ya está registrado.'
        };
    }
    //para encripta la contraseña
    const passwordEncriptado = await bcrypt.hash(datos.contrasena, 10);
    // Insertar el usuario
    const nuevoUsuario = {
        ...datos,
        telefono: telefonoValidado,
        password: passwordEncriptado,
        IDTipoUsuario: 4
    };
    const idUsuario = await insertarUsuario(nuevoUsuario);
    return {
        exitoso: true,
        mensaje: 'Usuario registrado correctamente.',
        idUsuario: idUsuario
    };
};

function validarFechaNacimiento(fecha) {
    if (!fecha || typeof fecha !== 'string') {
        return false;
    }

    const partes = fecha.split('-');
    if (partes.length !== 3) {
        return false;
    }

    const anio = Number(partes[0]);
    const mes = Number(partes[1]);
    const dia = Number(partes[2]);

    if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) {
        return false;
    }

    const nacimiento = new Date(`${fecha}T00:00:00`);
    const hoy = new Date();

    //comprobar que la fecha sea válida y exista

    if (
        Number.isNaN(nacimiento.getTime()) ||
        nacimiento.getFullYear() !== anio ||
        nacimiento.getMonth() !== mes - 1 ||
        nacimiento.getDate() !== dia) {
        return false;
    }

    //no permitir fechas futuras
    if (nacimiento > hoy) {
        return false;
    }

    //calcular edad exacta
    let edad = hoy.getFullYear() - nacimiento.getFullYear();

    const noHaCumplidoAnios =
        hoy.getMonth() < nacimiento.getMonth() ||
        (hoy.getMonth() === nacimiento.getMonth() &&
            hoy.getDate() < nacimiento.getDate());

    if (noHaCumplidoAnios) {
        edad--;
    }

    return edad >= 16 && edad < 110;
}

module.exports = { registrarUsuario, validarFechaNacimiento };