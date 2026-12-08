package com.url.shortener.repository;

import com.url.shortener.models.ClickEvent;
import com.url.shortener.models.UrlMapping;
import com.url.shortener.models.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ClickEventRepository extends JpaRepository<ClickEvent, Long> {

    interface DimensionAggregation {
        String getDimensionName();
        Long getTotalCount();
    }

    List<ClickEvent> findByUrlMappingAndClickDateBetween(
            UrlMapping urlMapping, LocalDateTime startDate, LocalDateTime endDate);

    List<ClickEvent> findByUrlMappingInAndClickDateBetween(
            List<UrlMapping> urlMappings, LocalDateTime startDate, LocalDateTime endDate);

    @Query("""
            SELECT c FROM ClickEvent c
            WHERE c.urlMapping.user = :user
              AND (c.urlMapping.deleted IS NULL OR c.urlMapping.deleted = false)
              AND c.clickDate BETWEEN :startDate AND :endDate
            """)
    List<ClickEvent> findByUserAndClickDateBetween(
            @Param("user") User user,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.deviceType, 'Unknown') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping = :urlMapping AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.deviceType, 'Unknown')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateDeviceByUrlMapping(
            @Param("urlMapping") UrlMapping urlMapping,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.os, 'Unknown') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping = :urlMapping AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.os, 'Unknown')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateOsByUrlMapping(
            @Param("urlMapping") UrlMapping urlMapping,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.browser, 'Unknown') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping = :urlMapping AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.browser, 'Unknown')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateBrowserByUrlMapping(
            @Param("urlMapping") UrlMapping urlMapping,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.referer, 'Direct') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping = :urlMapping AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.referer, 'Direct')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateRefererByUrlMapping(
            @Param("urlMapping") UrlMapping urlMapping,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.deviceType, 'Unknown') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping.user = :user
              AND (c.urlMapping.deleted IS NULL OR c.urlMapping.deleted = false)
              AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.deviceType, 'Unknown')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateDeviceByUser(
            @Param("user") User user,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.os, 'Unknown') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping.user = :user
              AND (c.urlMapping.deleted IS NULL OR c.urlMapping.deleted = false)
              AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.os, 'Unknown')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateOsByUser(
            @Param("user") User user,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.browser, 'Unknown') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping.user = :user
              AND (c.urlMapping.deleted IS NULL OR c.urlMapping.deleted = false)
              AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.browser, 'Unknown')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateBrowserByUser(
            @Param("user") User user,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    @Query("""
            SELECT COALESCE(c.referer, 'Direct') AS dimensionName, COUNT(c) AS totalCount
            FROM ClickEvent c
            WHERE c.urlMapping.user = :user
              AND (c.urlMapping.deleted IS NULL OR c.urlMapping.deleted = false)
              AND c.clickDate BETWEEN :startDate AND :endDate
            GROUP BY COALESCE(c.referer, 'Direct')
            ORDER BY COUNT(c) DESC
            """)
    List<DimensionAggregation> aggregateRefererByUser(
            @Param("user") User user,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);
}
