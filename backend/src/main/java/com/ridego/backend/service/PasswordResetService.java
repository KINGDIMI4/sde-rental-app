package com.ridego.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class PasswordResetService {

    private static final Logger log =
            LoggerFactory.getLogger(PasswordResetService.class);

    private final JdbcTemplate db;
    private final PasswordEncoder encoder;
    private final EmailService emailService;
    private final SecureRandom random = new SecureRandom();

    @Value("${app.frontend-url:http://localhost:5174}")
    private String frontendUrl;

    public PasswordResetService(
            JdbcTemplate db,
            PasswordEncoder encoder,
            EmailService emailService) {
        this.db = db;
        this.encoder = encoder;
        this.emailService = emailService;
    }

    @Transactional
    public Map<String, Object> forgotPassword(Map<String, Object> input) {

        Object emailValue = input.get("email");

        if (emailValue == null || emailValue.toString().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email address is required"
            );
        }

        String email = emailValue.toString().trim().toLowerCase();

        Map<String, Object> response = Map.of(
                "message",
                "If an account exists for that email, a password reset link will be sent."
        );

        var users = db.queryForList(
                "SELECT user_id, first_name, email FROM users " +
                "WHERE LOWER(email) = ? AND is_active = 1",
                email
        );

        if (users.isEmpty()) {
            return response;
        }

        Map<String, Object> user = users.get(0);

        long userId = ((Number) user.get("USER_ID")).longValue();
        String firstName = String.valueOf(user.get("FIRST_NAME"));
        String recipient = String.valueOf(user.get("EMAIL"));

        db.update(
                "UPDATE password_reset_tokens " +
                "SET used_at = SYSTIMESTAMP " +
                "WHERE user_id = ? AND used_at IS NULL",
                userId
        );

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);

        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        String tokenHash = sha256(token);

        db.update(
                "INSERT INTO password_reset_tokens " +
                "(user_id, token_hash, expires_at) " +
                "VALUES (?, ?, SYSTIMESTAMP + INTERVAL '30' MINUTE)",
                userId,
                tokenHash
        );

        String baseUrl = frontendUrl.replaceAll("/+$", "");

        String resetLink = baseUrl +
                "/reset-password?token=" + token;

        try {
            emailService.sendPasswordReset(
                    recipient,
                    firstName,
                    resetLink
            );
        } catch (MailException ex) {
            log.error("Password reset email could not be sent", ex);
        }

        return response;
    }

    @Transactional
    public Map<String, Object> resetPassword(Map<String, Object> input) {

        String token = required(input, "token");
        String newPassword = required(input, "password");

        if (newPassword.length() < 8) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters"
            );
        }

        String tokenHash = sha256(token);

        var tokens = db.queryForList(
                "SELECT reset_id, user_id " +
                "FROM password_reset_tokens " +
                "WHERE token_hash = ? " +
                "AND used_at IS NULL " +
                "AND expires_at > SYSTIMESTAMP " +
                "FOR UPDATE",
                tokenHash
        );

        if (tokens.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This password reset link is invalid or has expired."
            );
        }

        Map<String, Object> reset = tokens.get(0);

        long resetId = ((Number) reset.get("RESET_ID")).longValue();
        long userId = ((Number) reset.get("USER_ID")).longValue();

        int updated = db.update(
                "UPDATE password_reset_tokens " +
                "SET used_at = SYSTIMESTAMP " +
                "WHERE reset_id = ? " +
                "AND used_at IS NULL " +
                "AND expires_at > SYSTIMESTAMP",
                resetId
        );

        if (updated != 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This password reset link is invalid or has expired."
            );
        }

        db.update(
                "UPDATE users SET password_hash = ? WHERE user_id = ?",
                encoder.encode(newPassword),
                userId
        );

        db.update(
                "UPDATE password_reset_tokens " +
                "SET used_at = SYSTIMESTAMP " +
                "WHERE user_id = ? AND used_at IS NULL",
                userId
        );

        db.update(
                "UPDATE auth_sessions " +
                "SET revoked_at = SYSTIMESTAMP " +
                "WHERE user_id = ? AND revoked_at IS NULL",
                userId
        );

        return Map.of(
                "message",
                "Your password has been reset successfully. Please log in."
        );
    }

    private String required(Map<String, Object> input, String key) {
        Object value = input.get(key);

        if (value == null || value.toString().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    key + " is required"
            );
        }

        return value.toString();
    }

    private String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Could not generate password reset token hash",
                    ex
            );
        }
    }
}
