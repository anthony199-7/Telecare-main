import jwt from 'jsonwebtoken'

const authAdmin = async (req, res, next) => {
    try {
        const { atoken } = req.headers
        if (!atoken) {
            return res.status(401).json({ success: false, message: 'Not Authorized Login Again' })
        }
        const tokenDecode = jwt.verify(atoken, process.env.JWT_SECRET)
        const isCurrentAdminToken =
            tokenDecode?.role === 'admin' &&
            tokenDecode.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase()
        const isLegacyAdminToken =
            typeof tokenDecode === 'string' &&
            tokenDecode === process.env.ADMIN_EMAIL + process.env.ADMIN_PASSWORD
        if (!isCurrentAdminToken && !isLegacyAdminToken) {
            return res.status(401).json({ success: false, message: 'Not Authorized Login Again' })
        }
        next()
    } catch (error) {
        res.status(401).json({ success: false, message: 'Not Authorized Login Again' })
    }
}

export default authAdmin;
