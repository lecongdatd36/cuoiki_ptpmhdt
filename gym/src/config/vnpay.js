const crypto = require('crypto');

const VNPAY_CONFIG = {
    vnp_TmnCode: 'QBMMOGS9',
    vnp_HashSecret: 'HY76Y81EZH3X3QRRZL96UABT6TJBX6LK',
    vnp_Url: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
    vnp_Api: 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
    vnp_ReturnUrl: 'http://localhost:3000/api/payments/vnpay-return' // Server endpoint that will redirect to app
};

function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj) {
        if (obj.hasOwnProperty(key)) {
            str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}

function createVnpayUrl(amount, orderId, orderInfo, locale = 'vn') {
    const now = new Date();

    // Format to local time (YYYYMMDDHHmmss) instead of UTC to avoid immediate timeout
    const formatLocal = (d) => {
        const pad = (n) => String(n).padStart(2, '0');
        const yyyy = d.getFullYear();
        const MM = pad(d.getMonth() + 1);
        const dd = pad(d.getDate());
        const HH = pad(d.getHours());
        const mm = pad(d.getMinutes());
        const ss = pad(d.getSeconds());
        return `${yyyy}${MM}${dd}${HH}${mm}${ss}`;
    };

    const createDate = formatLocal(now);
    const expireDate = new Date(now.getTime() + 30 * 60 * 1000); // 30 minutes
    const expireDateFormatted = formatLocal(expireDate);

    const ipAddr = '127.0.0.1';

    console.log('VNPAY URL Generation:', {
        createDate,
        expireDate: expireDateFormatted,
        currentTimeLocal: now.toString(),
        expireInMinutes: 30,
        orderId,
        amount,
        orderInfo: orderInfo?.substring(0, 50) + '...'
    });

    const vnp_Params = {};
    vnp_Params['vnp_Version'] = '2.1.0';
    vnp_Params['vnp_Command'] = 'pay';
    vnp_Params['vnp_TmnCode'] = VNPAY_CONFIG.vnp_TmnCode;
    vnp_Params['vnp_Merchant'] = 'Test Merchant';
    vnp_Params['vnp_Locale'] = locale;
    vnp_Params['vnp_CurrCode'] = 'VND';
    vnp_Params['vnp_TxnRef'] = orderId;
    vnp_Params['vnp_OrderInfo'] = orderInfo;
    vnp_Params['vnp_OrderType'] = 'other';
    vnp_Params['vnp_Amount'] = amount * 100; // VNPAY expects amount in cents
    vnp_Params['vnp_ReturnUrl'] = VNPAY_CONFIG.vnp_ReturnUrl;
    vnp_Params['vnp_IpAddr'] = ipAddr;
    vnp_Params['vnp_CreateDate'] = createDate;
    vnp_Params['vnp_ExpireDate'] = expireDateFormatted;

    // Remove undefined parameters
    Object.keys(vnp_Params).forEach(key => {
        if (vnp_Params[key] === undefined || vnp_Params[key] === null) {
            delete vnp_Params[key];
        }
    });

    const sortedParams = sortObject(vnp_Params);
    const signData = Object.keys(sortedParams).map(key => `${key}=${sortedParams[key]}`).join('&');
    const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.vnp_HashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    vnp_Params['vnp_SecureHash'] = signed;

    // Build URL with proper encoding
    const queryString = Object.keys(vnp_Params)
        .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(vnp_Params[key])}`)
        .join('&');
    
    const paymentUrl = `${VNPAY_CONFIG.vnp_Url}?${queryString}`;

    console.log('VNPAY Final URL:', {
        baseUrl: VNPAY_CONFIG.vnp_Url,
        hasQueryString: queryString.length > 0,
        queryLength: queryString.length,
        finalUrlPreview: paymentUrl.substring(0, 100) + '...'
    });

    return paymentUrl;
}

function verifyVnpayReturn(vnp_Params) {
    const secureHash = vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    // Sort parameters alphabetically and encode properly
    const sortedKeys = Object.keys(vnp_Params).sort();
    const signData = sortedKeys.map(key => `${key}=${encodeURIComponent(vnp_Params[key]).replace(/%20/g, "+")}`).join('&');
    
    const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.vnp_HashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    console.log('VNPAY Verify Debug:', {
        originalHash: secureHash,
        calculatedHash: signed,
        signData: signData,
        hashSecret: VNPAY_CONFIG.vnp_HashSecret,
        paramsCount: sortedKeys.length,
        match: secureHash === signed
    });

    return secureHash === signed;
}

module.exports = {
    VNPAY_CONFIG,
    createVnpayUrl,
    verifyVnpayReturn
};