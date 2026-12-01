const { Favorite, Property, Kamar, PropertyImage, Notification } = require('../models');

const getFavorites = async (req, res) => {
  try {
    const favs = await Favorite.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Property,
          as: 'property',
          include: [
            { model: Kamar, as: 'rooms', attributes: ['id', 'status', 'harga_bulanan'] },
            { model: PropertyImage, as: 'images' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(favs);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat kos favorit', error: error.message });
  }
};

const toggleFavorite = async (req, res) => {
  try {
    const propertyId = parseInt(req.params.propertyId, 10);
    const property = await Property.findByPk(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Properti tidak ditemukan.' });
    }

    const existing = await Favorite.findOne({
      where: { user_id: req.user.id, property_id: propertyId },
    });

    if (existing) {
      await existing.destroy();
      return res.json({ favorited: false, message: 'Dihapus dari favorit.' });
    }

    await Favorite.create({ user_id: req.user.id, property_id: propertyId });
    return res.json({ favorited: true, message: 'Ditambahkan ke favorit.' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memperbarui favorit', error: error.message });
  }
};

const getUserDashboardSummary = async (req, res) => {
  try {
    const favoritesCount = await Favorite.count({ where: { user_id: req.user.id } });
    const unreadNotifs = await Notification.count({ where: { user_id: req.user.id, is_read: false } });

    return res.json({
      favorites_count: favoritesCount,
      unread_notifications: unreadNotifs,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat ringkasan dashboard user', error: error.message });
  }
};

module.exports = {
  getFavorites,
  toggleFavorite,
  getUserDashboardSummary,
};
