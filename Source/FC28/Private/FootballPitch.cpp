#include "FootballPitch.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/Material.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

AFootballPitch::AFootballPitch()
{
    PrimaryActorTick.bCanEverTick = false;
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Root")));
}

void AFootballPitch::CreateBox(const FString& Name, const FVector& Dimensions,
    const FVector& Location, const FLinearColor& Color, const float Yaw)
{
    UStaticMesh* Cube = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (!Cube) return;

    UStaticMeshComponent* Component = NewObject<UStaticMeshComponent>(this, FName(*Name));
    if (!Component) return;
    Component->SetStaticMesh(Cube);
    const bool bSolidGround = Name == TEXT("PitchBase") || Name.StartsWith(TEXT("GrassStrip_"));
    if (bSolidGround)
    {
        Component->SetCollisionProfileName(TEXT("BlockAll"));
        Component->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
    }
    else
    {
        Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    }
    Component->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
    Component->SetRelativeLocation(Location);
    Component->SetRelativeRotation(FRotator(0.0f, Yaw, 0.0f));
    Component->SetRelativeScale3D(FVector(Dimensions.X / 100.0f, Dimensions.Y / 100.0f, Dimensions.Z / 100.0f));

    UMaterialInterface* Base = LoadObject<UMaterialInterface>(nullptr,
        TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if (!Base) Base = UMaterial::GetDefaultMaterial(MD_Surface);
    if (UMaterialInstanceDynamic* Dynamic = UMaterialInstanceDynamic::Create(Base, this))
    {
        Dynamic->SetVectorParameterValue(FName("Color"), Color);
        Component->SetMaterial(0, Dynamic);
    }
    Component->RegisterComponent();
}

void AFootballPitch::CreateFloodlight(const FString& Name, const FVector& Location)
{
    CreateBox(Name + TEXT("_Pole"), FVector(34, 34, 1000), Location + FVector(0, 0, 500),
        FLinearColor(0.055f, 0.075f, 0.095f, 1.0f));
    CreateBox(Name + TEXT("_Bar"), FVector(380, 65, 38), Location + FVector(0, 0, 1000),
        FLinearColor(0.7f, 0.82f, 0.95f, 1.0f));

    UPointLightComponent* Light = NewObject<UPointLightComponent>(this, FName(*(Name + TEXT("_Light"))));
    if (Light)
    {
        Light->SetMobility(EComponentMobility::Movable);
        Light->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
        Light->SetRelativeLocation(Location + FVector(0, 0, 950));
        Light->SetIntensity(26000.0f);
        Light->SetAttenuationRadius(6000.0f);
        Light->SetLightColor(FLinearColor(0.76f, 0.86f, 1.0f));
        Light->SetCastShadows(true);
        Light->RegisterComponent();
    }
}

void AFootballPitch::BeginPlay()
{
    Super::BeginPlay();

    // A runtime-created world needs its own sun and ambient fill light.
    UDirectionalLightComponent* Sun = NewObject<UDirectionalLightComponent>(this, TEXT("FC28_Sun"));
    if (Sun)
    {
        Sun->SetMobility(EComponentMobility::Movable);
        Sun->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
        Sun->SetRelativeRotation(FRotator(-48.0f, -32.0f, 0.0f));
        Sun->SetIntensity(85000.0f);
        Sun->SetLightColor(FLinearColor(1.0f, 0.94f, 0.82f));
        Sun->SetCastShadows(true);
        Sun->RegisterComponent();
    }

    USkyLightComponent* Sky = NewObject<USkyLightComponent>(this, TEXT("FC28_SkyFill"));
    if (Sky)
    {
        Sky->SetMobility(EComponentMobility::Movable);
        Sky->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
        Sky->SetIntensity(0.8f);
        Sky->SetLightColor(FLinearColor(0.70f, 0.79f, 1.0f));
        Sky->RegisterComponent();
    }

    const FLinearColor GrassA(0.025f, 0.22f, 0.105f, 1.0f);
    const FLinearColor GrassB(0.035f, 0.27f, 0.13f, 1.0f);
    const FLinearColor Line(0.82f, 0.91f, 0.82f, 1.0f);
    const FLinearColor Stand(0.045f, 0.065f, 0.09f, 1.0f);
    const FLinearColor Seat(0.10f, 0.18f, 0.27f, 1.0f);

    // Full 105 x 68 metre playing surface, assembled from real 3D static meshes.
    CreateBox(TEXT("PitchBase"), FVector(10500, 6800, 24), FVector(0, 0, -15), GrassA);
    for (int32 Strip = 0; Strip < 10; ++Strip)
    {
        const float X = -4725.0f + Strip * 1050.0f;
        CreateBox(FString::Printf(TEXT("GrassStrip_%02d"), Strip), FVector(1050, 6790, 3),
            FVector(X, 0, -1.0f), Strip % 2 == 0 ? GrassA : GrassB);
    }

    // Boundary and halfway lines.
    CreateBox(TEXT("Touchline_North"), FVector(10500, 12, 6), FVector(0, 3394, 2), Line);
    CreateBox(TEXT("Touchline_South"), FVector(10500, 12, 6), FVector(0, -3394, 2), Line);
    CreateBox(TEXT("GoalLine_Left"), FVector(12, 6800, 6), FVector(-5244, 0, 2), Line);
    CreateBox(TEXT("GoalLine_Right"), FVector(12, 6800, 6), FVector(5244, 0, 2), Line);
    CreateBox(TEXT("HalfwayLine"), FVector(10, 6800, 6), FVector(0, 0, 2), Line);

    // Centre circle and spot.
    constexpr float Radius = 915.0f;
    for (int32 Segment = 0; Segment < 48; ++Segment)
    {
        const float Angle = 2.0f * PI * Segment / 48.0f;
        const float Degrees = FMath::RadiansToDegrees(Angle);
        const FVector Position(FMath::Cos(Angle) * Radius, FMath::Sin(Angle) * Radius, 3.0f);
        CreateBox(FString::Printf(TEXT("CentreCircle_%02d"), Segment), FVector(122, 12, 6),
            Position, Line, Degrees + 90.0f);
    }
    CreateBox(TEXT("CentreSpot"), FVector(30, 30, 8), FVector(0, 0, 4), Line);

    // Penalty and six-yard boxes.
    for (int32 Side : {-1, 1})
    {
        const float GoalX = Side * 5244.0f;
        const float BoxFrontX = Side * 3594.0f;
        const float SmallFrontX = Side * 4644.0f;
        for (int32 Sign : {-1, 1})
        {
            const float Y = Sign * 2016.0f;
            CreateBox(FString::Printf(TEXT("PenaltySide_%d_%d"), Side, Sign), FVector(1650, 10, 6),
                FVector(Side * 4419.0f, Y, 2), Line);
            CreateBox(FString::Printf(TEXT("SixYardSide_%d_%d"), Side, Sign), FVector(600, 10, 6),
                FVector(Side * 4944.0f, Sign * 914.0f, 2), Line);
        }
        CreateBox(FString::Printf(TEXT("PenaltyFront_%d"), Side), FVector(10, 4032, 6), FVector(BoxFrontX, 0, 2), Line);
        CreateBox(FString::Printf(TEXT("SixYardFront_%d"), Side), FVector(10, 1828, 6), FVector(SmallFrontX, 0, 2), Line);
        CreateBox(FString::Printf(TEXT("PenaltySpot_%d"), Side), FVector(28, 28, 8), FVector(Side * 4144.0f, 0, 4), Line);
        (void)GoalX;
    }

    // Stadium bowl: stepped stands outside the touchlines and behind each goal.
    for (int32 Row = 0; Row < 4; ++Row)
    {
        const float Y = 3850.0f + Row * 260.0f;
        const float Z = 110.0f + Row * 145.0f;
        CreateBox(FString::Printf(TEXT("NorthStand_%d"), Row), FVector(11600, 250, 190),
            FVector(0, Y, Z), Row % 2 ? Stand : Seat);
        CreateBox(FString::Printf(TEXT("SouthStand_%d"), Row), FVector(11600, 250, 190),
            FVector(0, -Y, Z), Row % 2 ? Stand : Seat);
        const float X = 5900.0f + Row * 250.0f;
        CreateBox(FString::Printf(TEXT("EastStand_%d"), Row), FVector(250, 7800, 190),
            FVector(X, 0, Z), Row % 2 ? Seat : Stand);
        CreateBox(FString::Printf(TEXT("WestStand_%d"), Row), FVector(250, 7800, 190),
            FVector(-X, 0, Z), Row % 2 ? Seat : Stand);
    }

    CreateFloodlight(TEXT("Floodlight_NE"), FVector(5550, 3700, 0));
    CreateFloodlight(TEXT("Floodlight_NW"), FVector(-5550, 3700, 0));
    CreateFloodlight(TEXT("Floodlight_SE"), FVector(5550, -3700, 0));
    CreateFloodlight(TEXT("Floodlight_SW"), FVector(-5550, -3700, 0));
}
