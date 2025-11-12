const authorizePermissions = (requiredPermissions) => {
    return (req, res, next) => {
        if (!req.user || !Array.isArray(req.user.permissions)) {
            return res.status(403).json({message: 'Access denied. User permissions not found or invalid.'});
        }
        const userPermissions = new Set(req.user.permissions);
        // Replace any placeholders like :id with actual values from req.params
        const resolvedPermissions = requiredPermissions.map(permission => {
            return permission.replace(/:([a-zA-Z0-9_]+)/g, (match, paramName) => {
                return req.params[paramName] || match; // replace with value if exists
            });
        });

        const hasAllPermissions = resolvedPermissions.every(permission =>
            userPermissions.has(permission)
        );
        if (!hasAllPermissions) {
            return res.status(403).json({message: 'Access denied. You do not have the necessary permissions.'});
        }

        next();
    };
};

module.exports = authorizePermissions;
