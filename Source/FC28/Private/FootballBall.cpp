#include "FootballBall.h"
#include "Components/SphereComponent.h"
#include "Components/StaticMeshComponent.h"
#include "UObject/ConstructorHelpers.h"

AFootballBall::AFootballBall()
{
    PrimaryActorTick.bCanEverTick = false;

    BallBody = CreateDefaultSubobject<USphereComponent>(TEXT("BallPhysics"));
    SetRootComponent(BallBody);
    BallBody->InitSphereRadius(22.0f);
    BallBody->SetCollisionProfileName(TEXT("PhysicsActor"));
    BallBody->SetSimulatePhysics(true);
    BallBody->SetEnableGravity(true);
    BallBody->SetLinearDamping(0.35f);
    BallBody->SetAngularDamping(0.65f);
    BallBody->SetMassOverrideInKg(NAME_None, 0.43f, true);
    BallBody->SetNotifyRigidBodyCollision(true);

    BallVisual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("BallVisual"));
    BallVisual->SetupAttachment(BallBody);
    BallVisual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (SphereMesh.Succeeded())
    {
        BallVisual->SetStaticMesh(SphereMesh.Object);
        BallVisual->SetRelativeScale3D(FVector(0.44f));
    }
}

void AFootballBall::ApplyKick(const FVector& Direction, const float Strength)
{
    if (!BallBody || !BallBody->IsSimulatingPhysics()) return;

    const FVector Impulse = Direction.GetSafeNormal() * Strength;
    BallBody->AddImpulse(Impulse, NAME_None, false);
}

void AFootballBall::ResetBall(const FVector& Location)
{
    if (!BallBody) return;

    BallBody->SetPhysicsLinearVelocity(FVector::ZeroVector);
    BallBody->SetPhysicsAngularVelocityInDegrees(FVector::ZeroVector);
    SetActorLocation(Location, false, nullptr, ETeleportType::TeleportPhysics);
    BallBody->WakeAllRigidBodies();
}
