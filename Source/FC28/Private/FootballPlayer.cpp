#include "FootballPlayer.h"
#include "FootballBall.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/Material.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"
#include "Kismet/GameplayStatics.h"

namespace FC28PlayerVisuals
{
    static void ConfigureVisual(UStaticMeshComponent* Component, USceneComponent* Parent,
        UStaticMesh* Mesh, const FVector& Location, const FVector& Scale)
    {
        if (!Component) return;
        Component->SetupAttachment(Parent);
        Component->SetStaticMesh(Mesh);
        Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Component->SetGenerateOverlapEvents(false);
        Component->SetRelativeLocation(Location);
        Component->SetRelativeScale3D(Scale);
    }

    static void SetTint(UStaticMeshComponent* Component, UObject* Outer, const FLinearColor& Color)
    {
        if (!Component) return;
        UMaterialInterface* Base = LoadObject<UMaterialInterface>(nullptr,
            TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
        if (!Base) Base = UMaterial::GetDefaultMaterial(MD_Surface);
        if (UMaterialInstanceDynamic* Dynamic = UMaterialInstanceDynamic::Create(Base, Outer))
        {
            Dynamic->SetVectorParameterValue(FName("Color"), Color);
            Component->SetMaterial(0, Dynamic);
        }
    }
}

AFootballPlayer::AFootballPlayer()
{
    PrimaryActorTick.bCanEverTick = true;
    GetCapsuleComponent()->InitCapsuleSize(42.0f, 96.0f);
    GetMesh()->SetVisibility(false);
    GetMesh()->SetCollisionEnabled(ECollisionEnabled::NoCollision);

    GetCharacterMovement()->MaxWalkSpeed = 520.0f;
    GetCharacterMovement()->MaxAcceleration = 1800.0f;
    GetCharacterMovement()->BrakingDecelerationWalking = 1800.0f;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    GetCharacterMovement()->RotationRate = FRotator(0.0f, 720.0f, 0.0f);
    bUseControllerRotationYaw = false;

    CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
    CameraBoom->SetupAttachment(GetCapsuleComponent());
    CameraBoom->SetRelativeLocation(FVector(0.0f, 0.0f, 115.0f));
    CameraBoom->TargetArmLength = 1180.0f;
    CameraBoom->SetRelativeRotation(FRotator(-27.0f, 0.0f, 0.0f));
    CameraBoom->bUsePawnControlRotation = true;
    CameraBoom->bEnableCameraLag = true;
    CameraBoom->CameraLagSpeed = 8.0f;

    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;

    TorsoMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Jersey"));
    HeadMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Head"));
    HairMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Hair"));
    LeftArmMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("LeftArm"));
    RightArmMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("RightArm"));
    LeftLegMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("LeftLeg"));
    RightLegMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("RightLeg"));
    LeftBootMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("LeftBoot"));
    RightBootMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("RightBoot"));

    static ConstructorHelpers::FObjectFinder<UStaticMesh> CylinderMesh(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));

    UStaticMesh* Cylinder = CylinderMesh.Succeeded() ? CylinderMesh.Object : nullptr;
    UStaticMesh* Sphere = SphereMesh.Succeeded() ? SphereMesh.Object : nullptr;
    UStaticMesh* Cube = CubeMesh.Succeeded() ? CubeMesh.Object : nullptr;

    FC28PlayerVisuals::ConfigureVisual(TorsoMesh, GetCapsuleComponent(), Cylinder,
        FVector(0, 0, 7), FVector(0.42f, 0.42f, 0.63f));
    FC28PlayerVisuals::ConfigureVisual(HeadMesh, GetCapsuleComponent(), Sphere,
        FVector(0, 0, 78), FVector(0.31f, 0.31f, 0.34f));
    FC28PlayerVisuals::ConfigureVisual(HairMesh, GetCapsuleComponent(), Sphere,
        FVector(0, 0, 91), FVector(0.29f, 0.29f, 0.13f));
    FC28PlayerVisuals::ConfigureVisual(LeftArmMesh, GetCapsuleComponent(), Cylinder,
        FVector(0, -39, 3), FVector(0.15f, 0.15f, 0.48f));
    FC28PlayerVisuals::ConfigureVisual(RightArmMesh, GetCapsuleComponent(), Cylinder,
        FVector(0, 39, 3), FVector(0.15f, 0.15f, 0.48f));
    FC28PlayerVisuals::ConfigureVisual(LeftLegMesh, GetCapsuleComponent(), Cylinder,
        FVector(0, -17, -48), FVector(0.17f, 0.17f, 0.48f));
    FC28PlayerVisuals::ConfigureVisual(RightLegMesh, GetCapsuleComponent(), Cylinder,
        FVector(0, 17, -48), FVector(0.17f, 0.17f, 0.48f));
    FC28PlayerVisuals::ConfigureVisual(LeftBootMesh, GetCapsuleComponent(), Cube,
        FVector(22, -17, -83), FVector(0.25f, 0.13f, 0.10f));
    FC28PlayerVisuals::ConfigureVisual(RightBootMesh, GetCapsuleComponent(), Cube,
        FVector(22, 17, -83), FVector(0.25f, 0.13f, 0.10f));
}

void AFootballPlayer::InitializePlayer(const bool bInBlueTeam, const bool bInAIPlayer,
    const bool bInChasesBall, AFootballBall* InBall, const FVector& InHomeLocation)
{
    bBlueTeam = bInBlueTeam;
    bAIPlayer = bInAIPlayer;
    bChasesBall = bInChasesBall;
    MatchBall = InBall;
    HomeLocation = InHomeLocation;
    ApplyTeamAppearance();
}

void AFootballPlayer::ApplyTeamAppearance()
{
    const FLinearColor TeamColor = bBlueTeam
        ? FLinearColor(0.025f, 0.22f, 0.92f, 1.0f)
        : FLinearColor(0.88f, 0.035f, 0.045f, 1.0f);
    const FLinearColor Skin(0.72f, 0.48f, 0.31f, 1.0f);
    const FLinearColor Dark(0.025f, 0.035f, 0.05f, 1.0f);
    FC28PlayerVisuals::SetTint(TorsoMesh, this, TeamColor);
    FC28PlayerVisuals::SetTint(HeadMesh, this, Skin);
    FC28PlayerVisuals::SetTint(HairMesh, this, Dark);
    FC28PlayerVisuals::SetTint(LeftArmMesh, this, Skin);
    FC28PlayerVisuals::SetTint(RightArmMesh, this, Skin);
    FC28PlayerVisuals::SetTint(LeftLegMesh, this, Dark);
    FC28PlayerVisuals::SetTint(RightLegMesh, this, Dark);
    FC28PlayerVisuals::SetTint(LeftBootMesh, this, FLinearColor::Black);
    FC28PlayerVisuals::SetTint(RightBootMesh, this, FLinearColor::Black);
}

void AFootballPlayer::Tick(const float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);

    if (bAIPlayer && bChasesBall && MatchBall)
    {
        FVector Target = MatchBall->GetActorLocation();
        Target.X += bBlueTeam ? -120.0f : 120.0f;
        Target.Z = GetActorLocation().Z;
        const FVector Delta = Target - GetActorLocation();
        if (Delta.Size2D() > 115.0f)
        {
            const FVector Direction = Delta.GetSafeNormal2D();
            FHitResult Hit;
            AddActorWorldOffset(Direction * 390.0f * DeltaSeconds, true, &Hit);
            SetActorRotation(FMath::RInterpTo(GetActorRotation(), Direction.Rotation(), DeltaSeconds, 5.0f));
        }
    }

    float AnimationSpeed = GetVelocity().Size2D();
    if (bAIPlayer && bChasesBall && MatchBall &&
        FVector::Dist2D(GetActorLocation(), MatchBall->GetActorLocation()) > 115.0f)
    {
        AnimationSpeed = 390.0f;
    }
    const float SpeedRatio = FMath::Clamp(AnimationSpeed / 520.0f, 0.0f, 1.4f);
    const float Swing = FMath::Sin(GetWorld()->GetTimeSeconds() * 12.0f) * 28.0f * SpeedRatio;
    if (LeftLegMesh) LeftLegMesh->SetRelativeRotation(FRotator(Swing, 0.0f, 0.0f));
    if (RightLegMesh) RightLegMesh->SetRelativeRotation(FRotator(-Swing, 0.0f, 0.0f));
    if (LeftArmMesh) LeftArmMesh->SetRelativeRotation(FRotator(-Swing * 0.35f, 0.0f, 0.0f));
    if (RightArmMesh) RightArmMesh->SetRelativeRotation(FRotator(Swing * 0.35f, 0.0f, 0.0f));
}

void AFootballPlayer::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
    Super::SetupPlayerInputComponent(PlayerInputComponent);
    check(PlayerInputComponent);

    PlayerInputComponent->BindAxis(TEXT("MoveForward"), this, &AFootballPlayer::MoveForward);
    PlayerInputComponent->BindAxis(TEXT("MoveRight"), this, &AFootballPlayer::MoveRight);
    PlayerInputComponent->BindAxis(TEXT("Turn"), this, &AFootballPlayer::TurnCamera);
    PlayerInputComponent->BindAxis(TEXT("LookUp"), this, &AFootballPlayer::LookCamera);
    PlayerInputComponent->BindAction(TEXT("Sprint"), IE_Pressed, this, &AFootballPlayer::StartSprint);
    PlayerInputComponent->BindAction(TEXT("Sprint"), IE_Released, this, &AFootballPlayer::StopSprint);
    PlayerInputComponent->BindAction(TEXT("Pass"), IE_Pressed, this, &AFootballPlayer::PassBall);
    PlayerInputComponent->BindAction(TEXT("Shoot"), IE_Pressed, this, &AFootballPlayer::ShootBall);
    PlayerInputComponent->BindAction(TEXT("Tackle"), IE_Pressed, this, &AFootballPlayer::TackleBall);
}

void AFootballPlayer::MoveForward(const float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
    {
        const FRotator Yaw(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
        AddMovementInput(FRotationMatrix(Yaw).GetUnitAxis(EAxis::X), Value);
    }
}

void AFootballPlayer::MoveRight(const float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
    {
        const FRotator Yaw(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
        AddMovementInput(FRotationMatrix(Yaw).GetUnitAxis(EAxis::Y), Value);
    }
}

void AFootballPlayer::TurnCamera(const float Value) { AddControllerYawInput(Value); }
void AFootballPlayer::LookCamera(const float Value) { AddControllerPitchInput(Value); }

void AFootballPlayer::StartSprint()
{
    GetCharacterMovement()->MaxWalkSpeed = 820.0f;
}

void AFootballPlayer::StopSprint()
{
    GetCharacterMovement()->MaxWalkSpeed = 520.0f;
}

void AFootballPlayer::KickNearbyBall(const float Strength, const float Lift)
{
    if (!MatchBall) return;
    const float Distance = FVector::Dist(GetActorLocation(), MatchBall->GetActorLocation());
    if (Distance > 650.0f) return;

    FVector Direction = GetActorForwardVector() + FVector(0.0f, 0.0f, Lift);
    MatchBall->ApplyKick(Direction, Strength);
}

void AFootballPlayer::PassBall() { KickNearbyBall(42000.0f, 0.10f); }
void AFootballPlayer::ShootBall() { KickNearbyBall(78000.0f, 0.24f); }
void AFootballPlayer::TackleBall() { KickNearbyBall(18000.0f, 0.03f); }
