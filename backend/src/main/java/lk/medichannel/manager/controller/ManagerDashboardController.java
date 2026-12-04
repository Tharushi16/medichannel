package lk.medichannel.manager.controller;

import lk.medichannel.manager.dto.ManagerDashboardDtos;
import lk.medichannel.manager.service.ManagerDashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerDashboardController {

    private final ManagerDashboardService dashboard;

    public ManagerDashboardController(ManagerDashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @GetMapping("/overview")
    public ManagerDashboardDtos.Overview overview() {
        return dashboard.overview();
    }
}
