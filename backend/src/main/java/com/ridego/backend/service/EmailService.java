package com.ridego.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String senderEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    // Send booking confirmation to a customer
    public void sendBookingConfirmation(
            String recipient,
            String firstName,
            Map<String, Object> reservation) {

        String bookingReference =
                String.valueOf(reservation.get("bookingReference"));

        String totalPrice =
                String.valueOf(reservation.get("totalPrice"));

        String currency =
                String.valueOf(reservation.get("currency"));

        String days =
                String.valueOf(reservation.get("days"));

        SimpleMailMessage email = new SimpleMailMessage();

        email.setFrom(senderEmail);
        email.setTo(recipient);
        email.setSubject("RIDEGO - Booking Confirmation");

        email.setText(
                "Hello " + firstName + ",\n\n" +
                "Your RIDEGO vehicle booking has been confirmed!\n\n" +
                "Thank you for choosing RIDEGO. We are happy to have you as our customer.\n\n" +
                "BOOKING DETAILS\n" +
                "--------------------------------\n" +
                "Booking Reference: " + bookingReference + "\n" +
                "Rental Duration: " + days + " days\n" +
                "Total Price: " + totalPrice + " " + currency + "\n" +
                "--------------------------------\n\n" +
                "Please keep this email for your records.\n" +
                "Use your booking reference when contacting our support team.\n\n" +
                "Thank you for choosing RIDEGO!\n\n" +
                "Best regards,\n" +
                "The RIDEGO Team"
        );

        mailSender.send(email);
    }

    // Send an admin reply to a customer
    public void sendCustomerReply(
            String recipient,
            String customerName,
            String originalSubject,
            String replyMessage) {

        SimpleMailMessage email = new SimpleMailMessage();

        email.setFrom(senderEmail);
        email.setTo(recipient);
        email.setSubject("RIDEGO - Re: " + originalSubject);

        email.setText(
                "Hello " + customerName + ",\n\n" +
                replyMessage + "\n\n" +
                "If you have any further questions, please contact our team.\n\n" +
                "Best regards,\n" +
                "The RIDEGO Support Team"
        );

        mailSender.send(email);
    }

    // Send a password-reset link to a customer
    public void sendPasswordReset(
            String recipient,
            String firstName,
            String resetLink) {

        SimpleMailMessage email = new SimpleMailMessage();

        email.setFrom(senderEmail);
        email.setTo(recipient);
        email.setSubject("RIDEGO - Password Reset Request");

        email.setText(
                "Hello " + firstName + ",\n\n" +
                "We received a request to reset the password for your RIDEGO account.\n\n" +
                "Click the link below to choose a new password:\n\n" +
                resetLink + "\n\n" +
                "This link will expire in 30 minutes and can only be used once.\n\n" +
                "If you did not request a password reset, you can safely ignore this email. " +
                "Your password will remain unchanged.\n\n" +
                "Best regards,\n" +
                "The RIDEGO Team"
        );

        mailSender.send(email);
    }
}
