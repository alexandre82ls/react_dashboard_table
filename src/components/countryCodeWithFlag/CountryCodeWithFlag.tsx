import React from 'react';

// Importa la lista de países desde tu archivo de países
import { countries } from '../../data';

interface CountryCodeWithFlagProps {
    code: string;
}

interface Country {
    iconClass: string;
    countryCode: string;
    name: string;
}

const CountryCodeWithFlag: React.FC<CountryCodeWithFlagProps> = ({ code }) => {
    const codeData = countries.find((c: Country) => c.countryCode === code);
    return (
        <div style={{ alignItems: 'center' }}>
            {codeData ? (
                <>
                    <span><i className={codeData.iconClass} style={{ marginRight: 6 }} title={codeData.name}></i></span>
                    {code}
                </>
            ) : (
                <span>{code}</span>
            )}
        </div>
    );
};

export default CountryCodeWithFlag;