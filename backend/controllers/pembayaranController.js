const { Pembayaran, Penghuni, Kamar } = require('../models');

const getOwnerScope = (user) => (user.role === 'SUPER_ADMIN' ? {} : { owner_id: user.id });

const getAllPembayaran = async (req, res) => {
  try {
    const list = await Pembayaran.findAll({
      where: getOwnerScope(req.user),
      include: [
        {
          model: Penghuni,
          as: 'penghuni',
          include: [{ model: Kamar, as: 'kamar', attributes: ['nomor_kamar'] }],
        },
      ],
      order: [['id', 'DESC']],
    });
    return res.json(list);
  } catch (error) {
    console.error('Error fetching pembayaran:', error);
    return res.status(500).json({ message: 'Gagal mengambil data pembayaran', error: error.message });
  }
};

const createPembayaran = async (req, res) => {
  try {
    const { penghuni_id, bulan, tanggal_bayar, jumlah, status } = req.body;

    if (!penghuni_id) return res.status(400).json({ message: 'Penghuni wajib dipilih!' });
    if (!bulan || !bulan.trim()) return res.status(400).json({ message: 'Bulan wajib diisi!' });
    if (!tanggal_bayar) return res.status(400).json({ message: 'Tanggal bayar wajib diisi!' });
    if (jumlah === undefined || jumlah === null || jumlah === '' || isNaN(jumlah) || parseInt(jumlah, 10) <= 0) {
      return res.status(400).json({ message: 'Jumlah pembayaran harus berupa angka lebih dari 0!' });
    }

    const penghuni = await Penghuni.findByPk(penghuni_id);
    if (!penghuni) return res.status(404).json({ message: 'Penghuni tidak ditemukan!' });
    if (req.user.role === 'ADMIN' && penghuni.owner_id && penghuni.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke penghuni ini!' });
    }

    const newPembayaran = await Pembayaran.create({
      property_id: penghuni.property_id,
      owner_id: penghuni.owner_id || req.user.id,
      user_id: penghuni.user_id,
      penghuni_id,
      bulan: bulan.trim(),
      tanggal_bayar,
      jumlah: parseInt(jumlah, 10),
      status: status || 'Belum Lunas',
    });

    const result = await Pembayaran.findByPk(newPembayaran.id, {
      include: [
        {
          model: Penghuni,
          as: 'penghuni',
          include: [{ model: Kamar, as: 'kamar', attributes: ['nomor_kamar'] }],
        },
      ],
    });

    return res.status(201).json({ message: 'Pembayaran berhasil ditambahkan', data: result });
  } catch (error) {
    console.error('Error creating pembayaran:', error);
    return res.status(500).json({ message: 'Gagal menambah pembayaran', error: error.message });
  }
};

const updatePembayaran = async (req, res) => {
  try {
    const { id } = req.params;
    const { penghuni_id, bulan, tanggal_bayar, jumlah, status } = req.body;

    const pembayaran = await Pembayaran.findByPk(id);
    if (!pembayaran) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
    if (req.user.role === 'ADMIN' && pembayaran.owner_id && pembayaran.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses mengubah pembayaran ini!' });
    }

    if (!penghuni_id) return res.status(400).json({ message: 'Penghuni wajib dipilih!' });
    if (!bulan || !bulan.trim()) return res.status(400).json({ message: 'Bulan wajib diisi!' });
    if (!tanggal_bayar) return res.status(400).json({ message: 'Tanggal bayar wajib diisi!' });
    if (jumlah === undefined || jumlah === null || jumlah === '' || isNaN(jumlah) || parseInt(jumlah, 10) <= 0) {
      return res.status(400).json({ message: 'Jumlah pembayaran harus berupa angka lebih dari 0!' });
    }

    const penghuni = await Penghuni.findByPk(penghuni_id);
    if (!penghuni) return res.status(404).json({ message: 'Penghuni tidak ditemukan!' });

    await pembayaran.update({
      property_id: penghuni.property_id,
      penghuni_id,
      bulan: bulan.trim(),
      tanggal_bayar,
      jumlah: parseInt(jumlah, 10),
      status: status || pembayaran.status,
    });

    const result = await Pembayaran.findByPk(id, {
      include: [
        {
          model: Penghuni,
          as: 'penghuni',
          include: [{ model: Kamar, as: 'kamar', attributes: ['nomor_kamar'] }],
        },
      ],
    });

    return res.json({ message: 'Data pembayaran berhasil diperbarui', data: result });
  } catch (error) {
    console.error('Error updating pembayaran:', error);
    return res.status(500).json({ message: 'Gagal mengubah data pembayaran', error: error.message });
  }
};

const deletePembayaran = async (req, res) => {
  try {
    const { id } = req.params;
    const pembayaran = await Pembayaran.findByPk(id);
    if (!pembayaran) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
    if (req.user.role === 'ADMIN' && pembayaran.owner_id && pembayaran.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses menghapus pembayaran ini!' });
    }

    await pembayaran.destroy();
    return res.json({ message: 'Pembayaran berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting pembayaran:', error);
    return res.status(500).json({ message: 'Gagal menghapus pembayaran', error: error.message });
  }
};

module.exports = {
  getAllPembayaran,
  createPembayaran,
  updatePembayaran,
  deletePembayaran,
};
