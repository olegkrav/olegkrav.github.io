export function buildMobile( phone, amount, bankMemberId = '10092', isInternational  = true) {
    let schemas = [
        /*"actorjournalt",
        "glossflowt",
        "craftanglet",
        "familyrelatet",
        "tidallogt",
        "pocketpilott",
        "greenreturnt",
        "briebalancet",
        "tbirdst",
        "clifflogt",
        "exitkint",
        "gymapp",
        "weavet",
        "wheels",
        "clanstrix",
        "catch",
        "logapp",
        "temperology",
        "plantu",
        "youreporter",
        "ressinside",
        "invault",
        "yellowt",
        "outpharmas",
        "freelancecase",
        "petraise",
        "framedit",
        "divevector",
        "shuttersmart",
        "feedaways",
        "toffice",
        "smarthome",
        "goaloriented",
        "tfinskills",
        "tdata",
        "tassets",
        "yourmoney",
        "tfinstudy",
        "mobtrs",
        "tguard",
        "tmydocs",*/
        "bank100000000004",
        "tinkoffbank",
        "tbank",

    ]

    if (isInternational) {
        schemas = schemas.filter(it => !["tinkoffbank", "bank100000000004"].includes(it))
    }

    //bank100000000004://://Main/PayByMobileNumber?numberPhone=%2B${phone}&amount=${amount}&bankMemberId=${bankMemberId}
    return schemas.map(s => {
        const prefix = `${s}://Main/`;
        return phone.length < 16
            ? `${prefix}PayByMobileNumber?numberPhone=%2B${phone}&amount=${amount}&bankMemberId=${bankMemberId}`
            : `${prefix}Pay/C2C?amount=${amount}&targetCardNumber=${phone}&numberCard=${phone}`;
    });
}

export function buildWeb( phone, amount, bankMemberId = '10092' ) {
    let url;
    const predefinedData = {
        moneyAmount: amount,
        currency: "RUB",
        phone: phone,
        dstCurrency: "643",
        bankMemberId: bankMemberId,
        workflowType: "RTLNTransfer"
    };
    const predefinedJson = JSON.stringify(predefinedData);
    return `https://www.tbank.ru/mybank/payments/persons/phone/?predefined=${encodeURIComponent(predefinedJson)}`;
}