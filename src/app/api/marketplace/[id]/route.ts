import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const vendor = await prisma.vendorprofile.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        businessName: true,
        description: true,
        logo: true,
        coverImage: true,
        address: true,
        city: true,
        state: true,
        zipCode: true,
        latitude: true,
        longitude: true,
        serviceRadius: true,
        gstNumber: true,
        bankDetails: true,
        verificationStatus: true,
        commissionRate: true,
        rating: true,
        reviewCount: true,
        completionRate: true,
        responseTime: true,
        totalBookings: true,
        searchScore: true,
        user: {
          select: { fullName: true, email: true, mobileNumber: true }
        },
        service: {
          select: {
            id: true,
            title: true,
            description: true,
            pricingType: true,
            basePrice: true,
            Renamedpackage: {
              select: {
                id: true,
                name: true,
                description: true,
                price: true,
                inclusions: true
              }
            },
            servicetype: {
              select: {
                id: true,
                name: true,
                subcategory: {
                  select: {
                    id: true,
                    name: true,
                    category: {
                      select: {
                        id: true,
                        name: true
                      }
                    }
                  }
                }
              }
            }
          }
        },
        portfolio: {
          select: {
            id: true,
            mediaUrl: true,
            mediaType: true,
            title: true
          }
        },
        review: {
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            user: { select: { fullName: true } }
          },
          orderBy: { createdAt: "desc" }
        },
        availability: {
          where: {
            date: { gte: new Date() }
          },
          take: 30,
          orderBy: { date: "asc" }
        },
      }
    });

    if (!vendor) {
      return NextResponse.json({ message: "Vendor not found" }, { status: 404 });
    }

    // Get similar vendors (same primary category)
    const primaryCategoryId = vendor.service?.[0]?.servicetype?.subcategory?.category?.id;
    let similarVendors: any[] = [];

    if (primaryCategoryId) {
      similarVendors = await prisma.vendorprofile.findMany({
        where: {
          id: { not: id },
          verificationStatus: "APPROVED",
          service: {
            some: {
              servicetype: {
                subcategory: {
                  categoryId: primaryCategoryId
                }
              }
            }
          }
        },
        take: 4,
        select: {
          id: true,
          businessName: true,
          coverImage: true,
          city: true,
          rating: true,
          reviewCount: true,
          service: {
            select: {
              basePrice: true,
              Renamedpackage: {
                select: {
                  price: true
                }
              }
            }
          },
          review: {
            select: {
              rating: true
            }
          }
        }
      });
    }

    return NextResponse.json({
      vendor,
      similarVendors: similarVendors.map(v => ({
        id: v.id,
        businessName: v.businessName,
        coverImage: v.coverImage,
        rating: v.review.length > 0 ? (v.review.reduce((acc: number, r: any) => acc + r.rating, 0) / v.review.length).toFixed(1) : "0.0",
        reviewCount: v.review.length,
        basePrice: v.service?.[0]?.Renamedpackage?.[0]?.price?.toString() || "0",
        city: v.city
      }))
    });
  } catch (error: any) {
    console.error("Vendor Profile API Error:", error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
