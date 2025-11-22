const planRepo = require("../repositories/planRepo");

exports.getAll = async (req, res) => {
    try {
        const plans = await planRepo.getAll();
        return res.json(plans);
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.create = async (req, res) => {
    try {
        const { name, price, duration_days, sessions_limit, description } = req.body;

        await planRepo.create(name, price, duration_days, sessions_limit, description);

        return res.json({ message: "Tạo gói thành công" });

    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const { name, price, duration_days, sessions_limit, description } = req.body;

        await planRepo.update(id, name, price, duration_days, sessions_limit, description);

        return res.json({ message: "Cập nhật thành công" });

    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.remove = async (req, res) => {
    try {
        await planRepo.remove(req.params.id);
        return res.json({ message: "Xóa thành công" });
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};
