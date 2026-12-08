export default function cachePolicy(req, res, next) {
    const isRead = ['GET', 'HEAD'].includes(req.method);

    res.setHeader(
        'Cache-Control',
        isRead ? 'private, no-cache' : 'no-store'
    );

    res.vary('Accept-Encoding');

    next();
}
