package com.url.shortener.repository;

import com.url.shortener.models.UrlMapping;
import com.url.shortener.models.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UrlMappingRepository extends JpaRepository<UrlMapping, Long> {
    UrlMapping findByShortUrl(String shortUrl);
    List<UrlMapping> findByUser(User user);
    List<UrlMapping> findByUserOrderByCreatedDateDesc(User user);
    boolean existsByShortUrl(String shortUrl);

    @Query("""
            SELECT u FROM UrlMapping u
            WHERE u.user = :user
              AND (u.deleted IS NULL OR u.deleted = false)
            """)
    Page<UrlMapping> findByUser(@Param("user") User user, Pageable pageable);

    @Query("""
            SELECT u FROM UrlMapping u
            WHERE u.user = :user
              AND (u.deleted IS NULL OR u.deleted = false)
              AND (LOWER(u.originalUrl) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.shortUrl) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(u.title, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<UrlMapping> searchByUser(
            @Param("user") User user,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("""
            SELECT COUNT(u) FROM UrlMapping u
            WHERE u.user = :user
              AND (u.deleted IS NULL OR u.deleted = false)
            """)
    long countByUser(@Param("user") User user);

    @Query("""
            SELECT COUNT(u) FROM UrlMapping u
            WHERE u.user = :user
              AND (u.deleted IS NULL OR u.deleted = false)
              AND (u.active IS NULL OR u.active = true)
            """)
    long countEnabledByUser(@Param("user") User user);

    @Query("""
            SELECT COALESCE(SUM(u.clickCount), 0) FROM UrlMapping u
            WHERE u.user = :user
              AND (u.deleted IS NULL OR u.deleted = false)
            """)
    Long sumClicksByUser(@Param("user") User user);

    @Query("""
            SELECT u FROM UrlMapping u
            WHERE u.user = :user
              AND (u.deleted IS NULL OR u.deleted = false)
            ORDER BY u.clickCount DESC, u.createdDate DESC
            """)
    List<UrlMapping> findTopLinksByUser(@Param("user") User user, Pageable pageable);

    @Modifying
    @Query("UPDATE UrlMapping u SET u.clickCount = u.clickCount + 1 WHERE u.shortUrl = :shortUrl")
    int incrementClickCountByShortUrl(@Param("shortUrl") String shortUrl);
}
