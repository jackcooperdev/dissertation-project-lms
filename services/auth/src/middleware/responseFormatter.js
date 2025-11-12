// middleware/responseFormatter.js

const responseFormatter = (req, res, next) => {
    res.success = (data, metadata = {}, links = {}, statusCode = 200) => {
        let status = 'success'
        if (data.status) {
            status = data.status;
            delete data.status;
        }
        res.status(statusCode).json({
            status,
            data,
            metadata,
            links
        });
    };

    res.error = (message, code = 400, details = {}) => {
        res.status(code).json({
            status: 'error',
            error: {
                code,
                message,
                details
            },
            metadata: {
                timestamp: new Date().toISOString(),
            }
        });
    };

    next();
};

module.exports = responseFormatter;