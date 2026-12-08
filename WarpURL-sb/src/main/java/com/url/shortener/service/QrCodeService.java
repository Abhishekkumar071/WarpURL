package com.url.shortener.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.EnumMap;
import java.util.Map;

/**
 * Generates crisp, scannable QR codes in SVG and PNG formats using ZXing.
 */
@Service
public class QrCodeService {

    private static final int MIN_SIZE = 120;
    private static final int MAX_SIZE = 1024;

    public int clampSize(int requestedSize) {
        return Math.min(MAX_SIZE, Math.max(MIN_SIZE, requestedSize));
    }

    public byte[] generateQrPng(String targetUrl, int requestedSize) {
        int size = clampSize(requestedSize);
        BitMatrix matrix = encodeMatrix(targetUrl, size, size);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Failed to encode PNG QR code", e);
        }
    }

    public String generateQrSvg(String targetUrl, int requestedSize) {
        int size = clampSize(requestedSize);
        BitMatrix matrix = encodeMatrix(targetUrl, 0, 0); // natural module grid
        int width = matrix.getWidth();
        int height = matrix.getHeight();

        StringBuilder path = new StringBuilder();
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                if (matrix.get(x, y)) {
                    path.append('M').append(x).append(',').append(y).append("h1v1h-1z");
                }
            }
        }

        return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 "
                + width + " " + height + "\" width=\"" + size + "\" height=\"" + size
                + "\" shape-rendering=\"crispEdges\">"
                + "<rect width=\"100%\" height=\"100%\" fill=\"#ffffff\"/>"
                + "<path d=\"" + path + "\" fill=\"#0f172a\"/>"
                + "</svg>";
    }

    private BitMatrix encodeMatrix(String targetUrl, int width, int height) {
        if (targetUrl == null || targetUrl.isBlank()) {
            throw new IllegalArgumentException("Target URL for QR generation cannot be blank");
        }
        Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
        hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
        hints.put(EncodeHintType.MARGIN, 2);
        hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
        try {
            return new QRCodeWriter().encode(targetUrl, BarcodeFormat.QR_CODE, width, height, hints);
        } catch (WriterException e) {
            throw new IllegalStateException("Failed to encode QR matrix", e);
        }
    }
}
