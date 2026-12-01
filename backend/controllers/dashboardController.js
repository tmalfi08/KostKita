const { Kamar, Penghuni, Pembayaran, Property } = require('../models');

const getOwnerScope = (user) => {
  if (!user || user.role === 'SUPER_ADMIN') return {};
  return { owner_id: user.id };
};

const getDashboardStats = async (req, res) => {
  try {
    const scope = getOwnerScope(req.user);

    const totalProperti = await Property.count({ where: scope });
    const totalKamar = await Kamar.count({ where: scope });
    const kamarTersedia = await Kamar.count({
      where: { ...scope, status: ['Tersedia', 'AVAILABLE'] },
    });
    const kamarDipesan = await Kamar.count({
      where: { ...scope, status: 'RESERVED' },
    });
    const kamarTerisi = await Kamar.count({
      where: { ...scope, status: ['Terisi', 'OCCUPIED'] },
    });
    const kamarMaintenance = await Kamar.count({
      where: { ...scope, status: 'MAINTENANCE' },
    });
    const totalPenghuni = await Penghuni.count({ where: scope });

    const totalLunasSum = await Pembayaran.sum('jumlah', {
      where: { ...scope, status: ['Lunas', 'PAID'] },
    });

    const tagihanBelumLunas = await Pembayaran.count({
      where: { ...scope, status: ['Belum Lunas', 'UNPAID', 'PENDING_VERIFICATION'] },
    });

    const recentPembayaran = await Pembayaran.findAll({
      where: scope,
      limit: 5,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Penghuni,
          as: 'penghuni',
          include: [{ model: Kamar, as: 'kamar', attributes: ['nomor_kamar'] }],
        },
      ],
    });

    return res.json({
      total_properti: totalProperti,
      total_kamar: totalKamar,
      kamar_tersedia: kamarTersedia,
      kamar_dipesan: kamarDipesan,
      kamar_terisi: kamarTerisi,
      kamar_maintenance: kamarMaintenance,
      total_penghuni: totalPenghuni,
      tagihan_belum_lunas: tagihanBelumLunas,
      pembayaran_bulan_ini: totalLunasSum || 0,
      recent_pembayaran: recentPembayaran,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return res.status(500).json({ message: 'Gagal mengambil data dashboard', error: error.message });
  }
};

module.exports = { getDashboardStats };
