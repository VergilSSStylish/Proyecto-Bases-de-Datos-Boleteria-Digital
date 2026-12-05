const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

const validarTelefono = (telefono) => { //funcion para validar los numeros de telefono
    if (typeof telefono !== 'string') {
        return null;
    }

    telefono = telefono.trim();

    if (!/^\+?[0-9]{1,15}$/.test(telefono)) {
        return null;
    }

    const numero = parsePhoneNumberFromString(telefono, 'HN');

    if (!numero || !numero.isValid()) {
        return null;
    }

    return numero.number;
};

module.exports = validarTelefono;