const db = require('./../db/main');

class Rating {
    static async onGet(req, res) {
        try {
            const ratings = await db.Ratings.getAllRatings();
            res.status(200).json(ratings);
        } catch (error) {
            res.status(500).json({ error: 'Failed to retrieve ratings: ' + error.message });
        }
    }

    static async onGetByID(req, res) {
        try {
            const id = req.body?.id ?? req.query?.id ?? req.params?.id;
            const rating = await db.Ratings.getRatingByID(id);
            if (rating) {
                res.status(200).json(rating);
            } else {
                res.status(404).json({ error: 'Rating not found' });
            }
        } catch (error) {
            res.status(500).json({ error: 'Failed to retrieve rating: ' + error.message });
        }
    }

    static async onPost(req, res) {
        try {
            const newRating = req.body;
            // console.log('Creating new rating:', newRating);
            const result = await db.Ratings.insertRating(newRating);
            res.status(201).json(result);
        } catch (error) {
            console.error('Error inserting rating:', error);
            res.status(500).json({ error: 'Failed to create rating: ' + error.message });
        }
    }

    static async onPatch(req, res) {
        try {
            const updatedRating = {
                ...req.body,
                id: req.body?.id ?? req.query?.id ?? req.params?.id
            };
            const result = await db.Ratings.updateRating(updatedRating);
            if (result.affectedRows > 0) {
                res.status(200).json({ message: 'Rating updated successfully' });
            } else {
                res.status(404).json({ error: 'Rating not found' });
            }
        } catch (error) {
            res.status(500).json({ error: 'Failed to update rating: ' + error.message });
        }
    }

    static async onDelete(req, res) {
        try {
            const id = req.body?.id ?? req.query?.id ?? req.params?.id;
            const result = await db.Ratings.deleteRating(id);
            if (result.affectedRows > 0) {
                res.status(200).json({ message: 'Rating deleted successfully' });
            } else {
                res.status(404).json({ error: 'Rating not found' });
            }
        } catch (error) {
            res.status(500).json({ error: 'Failed to delete rating: ' + error.message });
        }
    }
}

module.exports = Rating;