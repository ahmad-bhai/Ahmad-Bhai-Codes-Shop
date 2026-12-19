export default async function handler(req, res) {
    // CORS headers - Ab GET aur POST dono ko handle karega properly
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle Preflight OPTIONS request (CORS safety ke liye)
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    try {
        // URL parameters se ID nikalna (?id=...)
        const { searchParams } = new URL(req.url, `http://${req.headers.host}`);
        let incomingId = searchParams.get('id');

        if (!incomingId || !String(incomingId).trim()) {
            return res.status(200).json({ authorized: false, error: "ID parameters clear nahi hain" });
        }

        const projectID = "reactions-maker-site";
        const usersURL = `https://${projectID}-default-rtdb.firebaseio.com/users.json`;
        const manuURL = `https://${projectID}-default-rtdb.firebaseio.com/mini-users.json`;

        // Dono collections parallel fetch
        const [usersRes, manuRes] = await Promise.all([
            fetch(usersURL),
            fetch(manuURL)
        ]);

        if (!usersRes.ok || !manuRes.ok) {
            return res.status(200).json({ authorized: false, error: "Firebase connection issue" });
        }

        const [allUsers, allManu] = await Promise.all([
            usersRes.json(),
            manuRes.json()
        ]);

        const targetId = String(incomingId).trim();

        const isActiveInCollection = (collection) => {
            if (!collection || typeof collection !== 'object') return false;
            for (const key in collection) {
                const entry = collection[key];
                if (entry && String(entry.id).trim() === targetId) {
                    return entry.status === "active";
                }
            }
            return false;
        };

        const inUsers = isActiveInCollection(allUsers);
        const inManu = isActiveInCollection(allManu);

        // Sirf aik mein active ho to "F", dono mein ho ya dono mein na ho to false
        const isAuthorized = (inUsers || inManu) && !(inUsers && inManu);

        if (isAuthorized) {
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            return res.status(200).send("F");
        }

        return res.status(200).json({ authorized: false });
    } catch (error) {
        return res.status(200).json({ authorized: false, error: error.message });
    }
}
