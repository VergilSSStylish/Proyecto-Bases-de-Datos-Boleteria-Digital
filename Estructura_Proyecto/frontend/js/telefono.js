// inicializa el selector de paises
const inicializarTelefono = (input) => {
    const telefono = window.intlTelInput(input, {
        initialCountry: "hn",
        separateDialCode: true,
        strictMode: true,
        countrySearch: true,
        loadUtils: () => import("/vendor/intl-tel-input/js/utils.js")
    });

    return telefono;
};

// valida el numero de telefono
const esTelefonoValido = (telefono) => {
    return telefono.isValidNumber();
};

// obtiene el numero en formato internacional
const obtenerTelefono = (telefono) => {
    return telefono.getNumber();
};