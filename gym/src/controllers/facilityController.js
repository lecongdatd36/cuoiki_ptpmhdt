const facilityRepo = require('../repositories/facilityRepo');

class FacilityController {
    constructor() {
        this.getAllFacilities = this.getAllFacilities.bind(this);
        this.getFacilityById = this.getFacilityById.bind(this);
        this.createFacility = this.createFacility.bind(this);
        this.updateFacility = this.updateFacility.bind(this);
        this.deleteFacility = this.deleteFacility.bind(this);
        this.getAvailableFacilities = this.getAvailableFacilities.bind(this);
    }

    // Get all facilities
    async getAllFacilities(req, res) {
        try {
            const facilities = await facilityRepo.getAll();
            
            res.json({
                success: true,
                data: facilities
            });
        } catch (error) {
            console.error('Error getting facilities:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy danh sách khu vực'
            });
        }
    }

    // Get facility by ID
    async getFacilityById(req, res) {
        try {
            const { id } = req.params;
            const facility = await facilityRepo.getById(id);
            
            if (!facility) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy khu vực'
                });
            }
            
            res.json({
                success: true,
                data: facility
            });
        } catch (error) {
            console.error('Error getting facility:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy thông tin khu vực'
            });
        }
    }

    // Create new facility
    async createFacility(req, res) {
        try {
            const { name, location, facility_type, capacity, description, active = true } = req.body;
            
            if (!name || !location || !facility_type) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu thông tin bắt buộc'
                });
            }
            
            const facility = await facilityRepo.create({
                name,
                location,
                facility_type,
                capacity: capacity || 1,
                description,
                active
            });
            
            res.status(201).json({
                success: true,
                data: facility,
                message: 'Tạo khu vực thành công'
            });
        } catch (error) {
            console.error('Error creating facility:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi tạo khu vực'
            });
        }
    }

    // Update facility
    async updateFacility(req, res) {
        try {
            const { id } = req.params;
            const updateData = req.body;
            
            const facility = await facilityRepo.update(id, updateData);
            
            if (!facility) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy khu vực'
                });
            }
            
            res.json({
                success: true,
                data: facility,
                message: 'Cập nhật khu vực thành công'
            });
        } catch (error) {
            console.error('Error updating facility:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi cập nhật khu vực'
            });
        }
    }

    // Delete facility
    async deleteFacility(req, res) {
        try {
            const { id } = req.params;
            
            // Check if facility has any schedules
            const hasSchedules = await facilityRepo.hasSchedules(id);
            if (hasSchedules) {
                return res.status(400).json({
                    success: false,
                    message: 'Không thể xóa khu vực đang có lịch tập'
                });
            }
            
            const result = await facilityRepo.remove(id);
            
            if (!result) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy khu vực'
                });
            }
            
            res.json({
                success: true,
                message: 'Xóa khu vực thành công'
            });
        } catch (error) {
            console.error('Error deleting facility:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi xóa khu vực'
            });
        }
    }

    // Get available facilities for a specific time slot
    async getAvailableFacilities(req, res) {
        try {
            const { date, start_time, end_time } = req.query;
            
            if (!date || !start_time || !end_time) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu thông tin thời gian'
                });
            }
            
            const availableFacilities = await facilityRepo.getAvailableFacilities(date, start_time, end_time);
            
            res.json({
                success: true,
                data: availableFacilities
            });
        } catch (error) {
            console.error('Error getting available facilities:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy danh sách khu vực trống'
            });
        }
    }
}

module.exports = FacilityController;