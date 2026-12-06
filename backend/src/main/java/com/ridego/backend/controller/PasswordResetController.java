package com.ridego.backend.controller;

import com.ridego.backend.service.PasswordResetService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class PasswordResetController {

    private final PasswordResetService passwordResetService;

    public PasswordResetController(
            PasswordResetService passwordResetService) {
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(
            @RequestBody Map<String, Object> body) {
        return passwordResetService.forgotPassword(body);
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(
            @RequestBody Map<String, Object> body) {
        return passwordResetService.resetPassword(body);
    }
}
